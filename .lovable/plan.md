# Corrigir DNS do subdomínio `nas.barthribeiro.com.br`

O erro `DNS_PROBE_FINISHED_NXDOMAIN` significa que o subdomínio **não existe no DNS público** da Cloudflare. Quando você cria um Public Hostname dentro de um Tunnel, a Cloudflare *deveria* criar automaticamente um CNAME apontando para `<tunnel-id>.cfargotunnel.com`. Se está dando NXDOMAIN, uma dessas coisas aconteceu:

1. O domínio `barthribeiro.com.br` não está gerenciado na mesma conta Cloudflare onde o Tunnel foi criado.
2. Já existia um registro conflitante que impediu a criação automática.
3. O Public Hostname foi salvo mas o CNAME não foi gravado.

## Passos de diagnóstico e correção

### 1. Verificar se o domínio está na Cloudflare
No painel Cloudflare → **Websites**, confirmar que `barthribeiro.com.br` aparece com status **Active** e os nameservers do domínio (no registrador) apontam para os NS da Cloudflare.

- Se não estiver: adicionar o site na Cloudflare e trocar os nameservers no registrador. Sem isso, nada de DNS funciona.

### 2. Verificar o registro DNS
Cloudflare → domínio `barthribeiro.com.br` → **DNS → Records**. Procurar por `nas`.

- Deve existir um CNAME: `nas` → `<uuid>.cfargotunnel.com` (Proxied, nuvem laranja).
- Se **não existir**: criar manualmente.
  - Type: CNAME
  - Name: `nas`
  - Target: `<TUNNEL-ID>.cfargotunnel.com` (o ID do tunnel aparece na tela do tunnel no Zero Trust)
  - Proxy status: **Proxied** (laranja)
- Se existir mas **DNS only** (nuvem cinza): trocar para **Proxied**.

### 3. Sobre a porta 443
Você não precisa (e não deve) colocar `:443` no hostname público. A porta fica só na configuração de **serviço interno** do tunnel:
- Public Hostname: `nas.barthribeiro.com.br` (sem porta)
- Service: `https://192.168.1.15:443` **ou** `https://192.168.1.15` (equivalente)
- No TLS Verify: ligado (certificado autoassinado do TrueNAS)

Ou seja, a ausência de `:443` no domínio está correta — o problema é só o CNAME faltando.

### 4. Testar propagação
Após criar o CNAME:
- Esperar 1–2 minutos.
- Testar em `https://dnschecker.org` com `nas.barthribeiro.com.br` tipo CNAME.
- Deve retornar um alvo `*.cfargotunnel.com` em vários locais.
- Só então abrir `https://nas.barthribeiro.com.br` no navegador.

## O que preciso de você para seguir

- Print da tela **DNS → Records** da Cloudflare filtrando por `nas`.
- Print da tela do **Tunnel → Public Hostname** listando `nas.barthribeiro.com.br`.
- Confirmar se `barthribeiro.com.br` aparece como Active em **Websites** na Cloudflare.

Com esses três pontos identifico exatamente qual dos 3 cenários é o seu e mando o próximo passo.
