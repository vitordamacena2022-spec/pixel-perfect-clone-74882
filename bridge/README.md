# Ponte NAS — Barth Ribeiro RH

Servidor local que dá ao painel acesso seguro às pastas do NAS, pela rede
Tailscale. Sem dependências: só Node 18+.

## 1. Preparar a máquina ponte (PC, mini-PC, Raspberry Pi ou jail/VM no TrueNAS)

```bash
sudo apt install -y nodejs        # Node 18 ou superior
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up --hostname=ponte-nas
tailscale ip -4                   # anote o IP 100.x.y.z
```

Monte a pasta do NAS (se a ponte não for o próprio NAS):

```bash
sudo mkdir -p /mnt/NAS/BarthRibeiro/Arquivos
# /etc/fstab (SMB):
# //IP-DO-NAS/BarthRibeiro /mnt/NAS/BarthRibeiro cifs credentials=/root/.nascreds,uid=ponte,gid=ponte,_netdev 0 0
sudo mount -a
```

## 2. Instalar a ponte

```bash
sudo useradd -r -s /usr/sbin/nologin ponte
sudo mkdir -p /opt/ponte-nas
sudo cp server.mjs package.json /opt/ponte-nas/
sudo cp .env.example /opt/ponte-nas/.env
openssl rand -hex 32              # token — cole no .env em BRIDGE_TOKEN
sudo nano /opt/ponte-nas/.env     # ajuste NAS_ROOT, BRIDGE_BIND (IP Tailscale) e o token
sudo chown -R ponte:ponte /opt/ponte-nas && sudo chmod 600 /opt/ponte-nas/.env
```

## 3. Rodar 24h

```bash
sudo cp ponte-nas.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now ponte-nas
systemctl status ponte-nas
```

Teste:

```bash
curl http://100.x.y.z:8787/saude
curl -H "Authorization: Bearer SEU_TOKEN" "http://100.x.y.z:8787/nas/listar?pasta="
```

## 4. HTTPS e acesso do painel

O painel roda no navegador em HTTPS e não chama `http://` direto. Use o
Tailscale Serve para dar um certificado válido à ponte:

```bash
sudo tailscale serve --bg --https=443 http://127.0.0.1:8787
tailscale serve status     # mostra https://ponte-nas.<sua-tailnet>.ts.net
```

Com isso, `BRIDGE_BIND=127.0.0.1` já basta e o endereço público da ponte é o
`*.ts.net` — acessível apenas por dispositivos da sua tailnet.

Para permitir acesso de quem **não** está na tailnet (o painel publicado),
use `tailscale funnel --bg 8787` e mantenha o token como única barreira —
avalie o risco; o recomendado é o operador estar na tailnet.

## 5. Segurança aplicada

- Token obrigatório (`Authorization: Bearer`), comparado com `timingSafeEqual`.
- Escopos por token: `ver`, `enviar`, `excluir` e `prefixos` de pastas
  permitidas — pastas fora do escopo nem aparecem na listagem.
- Todo caminho é resolvido contra `NAS_ROOT`; `..` e caminhos absolutos são
  rejeitados com 400.
- CORS restrito a `BRIDGE_ORIGINS`.
- systemd com `ProtectSystem=strict` e escrita liberada só na pasta do NAS.
- Escuta em `127.0.0.1`/IP Tailscale — nunca em `0.0.0.0`.

## 6. Tokens com escopo (multiusuário)

```json
BRIDGE_TOKENS=[
  {"token":"tok_admin_...","escopos":["ver","enviar","excluir"],"prefixos":[""]},
  {"token":"tok_fiscal_...","escopos":["ver","enviar"],"prefixos":["Grupo-Passo"]},
  {"token":"tok_leitor_...","escopos":["ver"],"prefixos":["Grupo-Passo/Passos Confeccoes"]}
]
```

## 7. API

| Método | Rota | Corpo / query |
|---|---|---|
| GET | `/saude` | — |
| GET | `/nas/listar` | `?pasta=Empresa/2026-01` |
| GET | `/nas/baixar` | `?arquivo=Empresa/2026-01/a.pdf` |
| POST | `/nas/upload` | multipart: `pasta`, `file` (vários) |
| POST | `/nas/criar-pasta` | `{"pasta":"Empresa/2026-01"}` |
| POST | `/nas/renomear` | `{"de":"a/x.pdf","para":"a/y.pdf"}` |
| DELETE | `/nas/excluir` | `{"caminhos":["a/x.pdf"]}` |

O formato de `itens` é igual ao usado hoje em `src/lib/arquivos/storage.ts`
(`name`, `path`, `kind`, `size`, `updated_at`), então o módulo **Arquivos**
troca de backend sem mudar a interface.
