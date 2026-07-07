
# Migrar o protótipo completo e modernizar a estética

## O que está faltando hoje

O `PontoApp.tsx` atual (708 linhas) implementa só três telas: **Lançar ponto**, **Empresas** e **Fichas**. O protótipo enviado (2071 linhas) tem muito mais:

- **Sidebar lateral** com navegação colapsável e agrupada por setores
- **Painel** (dashboard) com números-herói, atalhos e resumo
- **Busca** de fichas
- **Recibos** de pagamento (1ª/2ª via, impressão A4, calculadora embutida)
- **Folha em lote** por empresa/mês
- **Calculadora de DSR** (fórmula provisória sinalizada)
- **Histórico** de fichas fechadas
- **Backup** (exportar/importar JSON)
- **Seed** automático da empresa "Lucky Star"
- Mini-calculadora, atalhos rápidos, ocorrências em lote
- Modais de confirmação, banners informativos, chips

## Escopo desta entrega

1. **Substituir `PontoApp.tsx`** pelo conteúdo do protótipo, adaptado ao projeto (TSX, imports do projeto, sem `React.` explícito).
2. **Persistência**: manter o padrão do protótipo (localStorage) para preservar o comportamento inteiro sem quebrar nada — os módulos Supabase (`repo.ts`) continuam no repositório mas ficam parados até você pedir. Motivo: o protótipo usa localStorage em ~40 pontos; converter tudo para Supabase agora sai do escopo "só mudar estética".
3. **IA**: manter a chamada direta ao Claude do protótipo, com campo para o usuário colar a chave (persistida em localStorage). Assim funciona sem servidor. O `ia.functions.ts` fica no repo mas sem uso.
4. **Estética moderna e empresarial**:
   - Paleta neutra corporativa (grafite/branco/azul-esverdeado sóbrio no lugar do verde-água mais vivo do protótipo)
   - Tipografia: display serifada refinada (Fraunces) + Inter para corpo + JetBrains Mono
   - Sombras em camadas, cantos suaves, densidade tipo dashboard SaaS
   - Sidebar com hierarquia clara, ícone-marca discreto, seções tipográficas
   - Cards com header/label tipo relatório contábil
   - Tabelas tipo "ledger" com zebra sutil e destaques por cor
   - Estados de foco/hover consistentes e acessíveis
   - Modo escuro refinado (não só inverter cores)
   - Micro-animações discretas (entrada de modal, hover de card, transição de sidebar)

## Estrutura de arquivos

```text
src/
├── components/
│   └── PontoApp.tsx            (reescrito — ~2000 linhas do protótipo, TSX)
├── lib/ponto/
│   ├── styles.ts               (reescrito — CSS empresarial moderno)
│   ├── calculo.ts              (mantido — reusado pelo novo App)
│   ├── xlsx.ts                 (mantido)
│   ├── types.ts                (mantido, possivelmente ampliado)
│   ├── ia.functions.ts         (mantido — sem uso por ora)
│   └── repo.ts                 (mantido — sem uso por ora)
└── routes/
    ├── __root.tsx              (link para fontes Fraunces/Inter/JetBrains)
    └── index.tsx               (renderiza PontoApp sem prop de auth)
```

## Detalhes técnicos

- Todo o código do protótipo é copiado 1:1 preservando lógica (cálculos, migrações de schema, seed Lucky Star, reparo de JSON da IA, redimensionamento de imagem, geração de recibo HTML). Só ajustes de sintaxe: JS → TSX com `any` onde o protótipo não tipava, `React.` → import direto, `Component.tsx` como default export.
- O CSS do protótipo é totalmente reescrito com uma paleta e tipografia novas, mas **preserva todos os nomes de classe** (`.shell`, `.side`, `.card`, `.ledger`, `.stamp`, `.minicalc`, `.gav`, etc.) para não quebrar o JSX.
- Fontes carregadas via `<link>` em `__root.tsx` (não `@import` em CSS — regra do Tailwind v4).
- Chave Anthropic guardada em `localStorage["cp_ak"]`; modal de "Configurações" para colar/limpar.
- Auth continua desligada (rota `/` renderiza direto).

## Fora do escopo desta entrega

- Migrar dados de localStorage para Supabase
- Multi-usuário / compartilhamento entre contadores
- Rota `/auth` (segue removida)
- Refazer o motor de IA para server function
- Testes automatizados

Quando você quiser sincronizar dados na nuvem ou voltar login, faço numa próxima etapa.

## Confirmação

Se ok, executo a substituição inteira em um passo e mando print do resultado (claro e escuro).
