# Simplificação visual (progressive disclosure)

O `PontoApp.tsx` tem ~2.300 linhas e concentra praticamente todas as telas
citadas. Fazer toda a reorganização (Lançar ponto, Empresas, Recibos, Fichas,
Fechamento, Arquivos, Sidebar) numa única passagem quebra a chance de validar
cada tela e aumenta o risco de regressão em cálculos que acabamos de estabilizar
(salário, minuto, DSR). Proponho executar em 4 fases pequenas e verificáveis,
mantendo 100% das funcionalidades.

## Padrões globais (introduzidos na Fase 0)

Criar helpers reutilizáveis em `src/components/ui-ponto/`:

- `<CardRecolhivel>` — cabeçalho (título + resumo 1 linha + chevron), fechado
  por padrão, transição 180ms, respeita `prefers-reduced-motion`.
- `<Drawer lateral>` sobre shadcn Sheet — usado para "+ Novo X" e edição de
  funcionário.
- `<BarraSticky>` — rodapé fixo para totais + ações principais.
- `<PassoResumo>` — linha "✓ label · valor · [editar]" para etapas concluídas.
- `<EstadoVazio>` — ícone suave + título serifa + frase + CTA.
- Regra: no máximo 1 card totalmente aberto por tela (estado controlado por
  contexto local, `openId`).

## Fase 1 — Lançar ponto (prioridade)

- Substituir o stepper atual por navegação real: só o passo atual expandido;
  Identificação / Jornada / Foto+IA viram `<PassoResumo>` com "editar".
- Conferência = grade do mês em tela cheia.
  - "Preenchimento rápido" e "Ocorrência em lote" saem para um Popover
    "Ferramentas ▾" no cabeçalho da grade.
  - Toggle "Cartão incompleto" sobe para o cabeçalho da grade.
  - "Foto do cartão" vira accordion com miniatura após leitura da IA.
- `<BarraSticky>` no rodapé com totais (trab/prev/dias/extras/faltas/saldo) em
  mono + botões "Fechar ponto" e "Gerar recibo desta ficha".

## Fase 2 — Empresas + Recibos

Empresas:
- Botão "+ Nova empresa" no topo abrindo Drawer com o formulário atual.
- Gaveteiro (lista) vira conteúdo principal; card fechado mostra nome, cidade/UF,
  nº de funcionários.
- Dentro de uma empresa: "Feriados municipais" e "Setores" em accordions.
- Edição de funcionário abre em Drawer lateral com "Ver extrato" no rodapé
  (extrato deixa de existir no menu).

Recibos:
- Tabs "Individual" | "Em lote".
- Campos técnicos (jornada mensal, dias úteis, domingos+feriados, valor hora)
  em accordion "Ajustes avançados ▾", auto-calculados.
- Composição sempre visível estilo cupom (mono, alinhado à direita, total
  grande).
- "Gerar PDF" na `<BarraSticky>`.

## Fase 3 — Fichas, Fechamento, Arquivos, Sidebar

- Fichas: resultados agrupados em accordions Empresa → competência, com
  contagem.
- Fechamento: filtros numa linha; menu "Exportar ▾" agrupando as exportações.
- Arquivos: breadcrumb clicável já existe; passar ações da lista para hover
  apenas.
- Sidebar:
  - Ordem: Painel · Lançar ponto · Fichas · Fechamento · Recibos · Empresas ·
    Arquivos · [Sistema: Usuários, Backup, Configurações].
  - Remover "Calculadora DSR" e "Extrato do funcionário" (extrato via botão em
    Empresas).
  - Grupo "Em breve" (Contábil/Fiscal/Rural) recolhível, fechado, no fim.
  - Consolidar o "Barth Ribeiro RH" duplicado no topo.

## Notas técnicas

- Nenhuma lógica de cálculo, sync, RBAC, MCP, IA ou repo é tocada — só JSX,
  estilos e organização de estado local de UI.
- Cada fase entrega um commit navegável; posso rodar `tsgo` e verificar a UI
  com Playwright ao fim de cada fase.
- Estimativa de tamanho: Fase 1 ~ 250 linhas alteradas; Fase 2 ~ 300; Fase 3
  ~ 200; Fase 0 ~ 200 linhas novas.

## Pergunta antes de começar

Confirma que posso executar as 4 fases em sequência nesta mesma conversa (uma
mensagem por fase, com verificação visual entre elas)? Ou prefere que eu já
mande a Fase 0 + Fase 1 juntas neste turno e pare para você validar antes de
seguir?
