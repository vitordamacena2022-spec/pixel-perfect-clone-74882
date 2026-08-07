import type { Page, Route } from "@playwright/test";

/*
 * Harness de sessão para os testes de ponta a ponta.
 *
 * O sistema inteiro fica atrás de login (`src/routes/index.tsx` redireciona para
 * /login no `beforeLoad`), e não existe credencial de teste. Em vez de forjar o
 * localStorage — cujo formato interno muda entre versões do supabase-js — nós
 * interceptamos a resposta do endpoint de login: o app percorre o fluxo real, a
 * própria biblioteca guarda a sessão do jeito dela, e o redirect acontece igual.
 *
 * Nada aqui toca o Supabase de produção. As respostas são fixas, o que também
 * torna os screenshots de referência determinísticos.
 */

const EMAIL = "teste@barthribeiro.local";
const SENHA = "harness-de-teste";

const USUARIO = {
  id: "00000000-0000-4000-8000-000000000001",
  aud: "authenticated",
  role: "authenticated",
  email: EMAIL,
  email_confirmed_at: "2026-01-01T00:00:00Z",
  phone: "",
  confirmed_at: "2026-01-01T00:00:00Z",
  last_sign_in_at: "2026-01-01T00:00:00Z",
  app_metadata: { provider: "email", providers: ["email"] },
  user_metadata: { nome: "Conta de teste" },
  identities: [],
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
  is_anonymous: false,
};

// JWT bem-formado (3 partes base64url), não assinado — nenhuma verificação
// acontece no cliente. `exp` distante para a biblioteca não tentar renovar.
function jwtFalso(): string {
  const b64 = (o: unknown) =>
    Buffer.from(JSON.stringify(o))
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
  const exp = Math.floor(Date.parse("2099-01-01T00:00:00Z") / 1000);
  return [
    b64({ alg: "HS256", typ: "JWT" }),
    b64({ sub: USUARIO.id, email: EMAIL, role: "authenticated", aud: "authenticated", exp, iat: 1_700_000_000 }),
    "assinatura-falsa-de-teste",
  ].join(".");
}

const sessaoFalsa = () => ({
  access_token: jwtFalso(),
  token_type: "bearer",
  expires_in: 3_600_000_000,
  expires_at: Math.floor(Date.parse("2099-01-01T00:00:00Z") / 1000),
  refresh_token: "refresh-falso-de-teste",
  user: USUARIO,
});

/* --------------------------------------------------------------- fixtures --- */

export const EMPRESA_ID = "10000000-0000-4000-8000-000000000001";
export const EMPRESA2_ID = "10000000-0000-4000-8000-000000000002";
export const FUNC_ID = "20000000-0000-4000-8000-000000000001";

/*
 * DUAS empresas, e não uma.
 *
 * Com uma só, `empresas.find(...) || empresas[0]` acerta sempre — o fallback
 * que punha a empresa errada no recibo era invisível para qualquer teste, por
 * construção. Toda a classe de defeito de seleção de empresa só é observável
 * a partir da segunda.
 */
const EMPRESAS = [
  {
    id: EMPRESA_ID,
    nome: "Aurora Alimentos",
    cidade: "Cuiabá",
    uf: "MT",
    j_sem: 8, j_sex: 8, j_sab: 4, tol: 10,
    corpus: true, carnaval: false,
    feriados_extras: [], setores: ["Produção", "Administrativo"],
    // Ocorrência própria desta empresa, além das oito da CLT.
    ocorrencias: [{ nome: "Descanso obrigatório", efeito: "abona" }],
    grupo_id: "50000000-0000-4000-8000-000000000001",
    created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z",
  },
  {
    id: EMPRESA2_ID,
    nome: "Boa Safra Transportes",
    cidade: "Rondonópolis",
    uf: "MT",
    j_sem: 8, j_sex: 8, j_sab: 0, tol: 5,
    corpus: false, carnaval: true,
    feriados_extras: [], setores: ["Frota"],
    ocorrencias: [],
    created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z",
  },
];

const FUNCIONARIOS = [
  {
    id: FUNC_ID, empresa_id: EMPRESA_ID, nome: "Alzira Nogueira",
    j_sem: 8, j_sex: 8, j_sab: 4, tol: 10, salario: 2400,
    created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "20000000-0000-4000-8000-000000000002", empresa_id: EMPRESA_ID, nome: "Benedito Rocha",
    j_sem: 8, j_sex: 8, j_sab: 0, tol: 10, salario: 3100,
    created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z",
  },
  // Sem salário de propósito: é com ele que se prova que o recibo não herda o
  // salário do funcionário selecionado antes.
  {
    id: "20000000-0000-4000-8000-000000000003", empresa_id: EMPRESA_ID, nome: "Carla Menezes",
    j_sem: 8, j_sex: 8, j_sab: 0, tol: 10, salario: null,
    created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z",
  },
  // Da segunda empresa: é por ele que se percebe se a tela caiu na empresa errada.
  {
    id: "20000000-0000-4000-8000-000000000004", empresa_id: EMPRESA2_ID, nome: "Dorival Prates",
    j_sem: 8, j_sex: 8, j_sab: 0, tol: 5, salario: 4200, status: "ativo",
    created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z",
  },
  // Desligado: some dos seletores de trabalho e continua no cadastro e nas
  // fichas antigas. É por ele que se prova que "inativo" não é o mesmo que
  // "excluído".
  {
    id: "20000000-0000-4000-8000-000000000005", empresa_id: EMPRESA_ID, nome: "Eurides Tavares",
    j_sem: 8, j_sex: 8, j_sab: 4, tol: 10, salario: 2600,
    status: "inativo", admissao: "2024-03-01", demissao: "2026-06-30",
    created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z",
  },
];

// Um grupo com as duas empresas do "mesmo dono", que é o caso real do
// escritório: The Best e Passos.
const GRUPO_ID = "50000000-0000-4000-8000-000000000001";
const GRUPOS = [
  { id: GRUPO_ID, nome: "Grupo Aurora", created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z" },
];

// O usuário de teste é admin_geral, para as telas de Sistema aparecerem.
const PERFIS = [
  { user_id: USUARIO.id, nome: "Conta de teste", admin_geral: true, created_at: "2026-01-01T00:00:00Z" },
];
const PERMISSOES = ["rh", "fiscal", "contabil", "arquivos", "sistema"].map((modulo) => ({
  user_id: USUARIO.id, modulo, papel: "admin_setor",
}));

// As rubricas da CLT, como a migration semeia. "Acordo de compensação" é a
// rubrica própria do escritório, para testar o que não vem da CLT.
const RUBRICAS = [
  { id: "FALTA (injustificada)", nome: "FALTA (injustificada)", efeito: "desconta", clt: true, ordem: 1 },
  { id: "ATESTADO", nome: "ATESTADO", efeito: "abona", clt: true, ordem: 2 },
  { id: "FÉRIAS", nome: "FÉRIAS", efeito: "abona", clt: true, ordem: 3 },
  { id: "FOLGA", nome: "FOLGA", efeito: "abona", clt: true, ordem: 4 },
  { id: "AFASTADO", nome: "AFASTADO", efeito: "abona", clt: true, ordem: 5 },
  { id: "NÃO ADMITIDO", nome: "NÃO ADMITIDO", efeito: "abona", clt: true, ordem: 6 },
  { id: "DESLIGADO", nome: "DESLIGADO", efeito: "abona", clt: true, ordem: 7 },
  { id: "rb_acordo01", nome: "Acordo de compensação", efeito: "abona", clt: false, ordem: 8 },
];

// Um filtro de busca salvo, marcado como padrão do painel de RH: é ele que
// prova que a tela de Arquivos abre com o recorte pronto em vez de varrer o
// acervo inteiro.
const FILTROS_ARQUIVOS = [
  {
    id: "40000000-0000-4000-8000-000000000001",
    nome: "Pastas do RH", modulo: "rh", pasta: "Recursos Humanos",
    tipo: "todos", ext: "pdf", periodo: "todos", padrao: true, ordem: 1,
    created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z",
  },
];

const TABELAS: Record<string, unknown[]> = {
  empresas: EMPRESAS,
  funcionarios: FUNCIONARIOS,
  fichas: [],
  perfis: PERFIS,
  permissoes: PERMISSOES,
  rubricas: RUBRICAS,
  filtros_arquivos: FILTROS_ARQUIVOS,
  grupos: GRUPOS,
};

const tabelaDaUrl = (url: string) => url.match(/\/rest\/v1\/([a-z_]+)/i)?.[1] ?? "";

/* ----------------------------------------------------------------- setup --- */

export type OpcoesHarness = {
  /**
   * Atraso, em ms, aplicado às leituras do banco.
   *
   * Existe para poder observar a janela entre "a tela ficou utilizável" (o
   * cache local já preencheu tudo) e "a carga do banco terminou". É nessa
   * janela que o salvamento automático não tem como gravar, e é ela que o
   * indicador de estado precisa contar com honestidade.
   */
  atrasoGet?: number;
  /**
   * Tabelas às quais o atraso se aplica. Sem isto, ele vale para todas — e o
   * login também espera, então a tela só fica utilizável quando a carga já
   * terminou e a janela que se queria observar não chega a existir.
   */
  atrasarSomente?: string[];
  /**
   * Tabela cujas gravações o banco vai recusar, como se uma coluna não
   * existisse. É o caso normal quando a migration não foi aplicada antes do
   * deploy — o PostgREST recusa tudo e a tela precisa dizer isso.
   */
  recusarEscritaEm?: string;
  /**
   * Empresas a mais no cadastro, além das do fixture.
   *
   * Existe porque o cadastro real tem oito empresas, TRÊS delas com o nome
   * exatamente igual ("The Best"), e quatro no mesmo grupo. O fixture tem duas,
   * de nomes distintos — forma boa demais para observar defeito de lista.
   */
  empresasExtras?: any[];
  /** Grupos a mais, pelo mesmo motivo. */
  gruposExtras?: any[];
  /**
   * Fichas já no banco antes de a tela abrir.
   *
   * O armazém nasce sem fichas, e isso escondia uma classe inteira de defeito:
   * a decisão de carga olhava empresas E fichas juntas, então sem ficha no
   * banco o ramo defeituoso nunca era alcançado.
   */
  fichasExtras?: any[];
};

/** Alavancas que o teste pode acionar depois que a página já está de pé. */
export type ControleHarness = {
  /** Passa a recusar gravações na tabela; `null` volta a aceitar. */
  recusarEscritaEm(tabela: string | null): void;
  /** Quantas gravações (não-GET) chegaram à tabela, aceitas ou recusadas. */
  tentativasDeEscrita(tabela: string): number;
};

/** Instala as interceptações. Chame ANTES do primeiro `page.goto`. */
export async function instalarInterceptacoes(page: Page, opcoes: OpcoesHarness = {}): Promise<ControleHarness> {
  await page.route("**/auth/v1/**", async (route: Route) => {
    const url = route.request().url();
    const json = (corpo: unknown) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(corpo) });
    if (url.includes("/token")) return json(sessaoFalsa());
    if (url.includes("/user")) return json(USUARIO);
    if (url.includes("/logout")) return route.fulfill({ status: 204, body: "" });
    return json({});
  });

  /*
   * Armazém por página, não global: cada teste começa limpo.
   *
   * As fichas gravadas ficam aqui e voltam no próximo GET. Sem isso não há como
   * provar que o rascunho sobrevive a um recarregamento — o teste passaria com
   * ou sem salvamento, e não provaria nada.
   */
  /*
   * `empresas`, `funcionarios` e `grupos` entram com CÓPIA dos fixtures.
   *
   * Sem isso, gravar uma empresa e recarregar devolvia o fixture original: o
   * que foi salvo simplesmente não era observável, e qualquer teste sobre
   * persistência de cadastro passaria sem provar nada. Cópia profunda porque os
   * fixtures são compartilhados entre testes — mutar o original faria um teste
   * contaminar o seguinte, com falha em lugar nenhum perto da causa.
   */
  const armazem: Record<string, any[]> = {
    fichas: [...(opcoes.fichasExtras || [])],
    empresas: [...JSON.parse(JSON.stringify(TABELAS.empresas)), ...(opcoes.empresasExtras || [])],
    funcionarios: JSON.parse(JSON.stringify(TABELAS.funcionarios)),
    grupos: [...JSON.parse(JSON.stringify(TABELAS.grupos)), ...(opcoes.gruposExtras || [])],
  };
  let recusando: string | null = opcoes.recusarEscritaEm ?? null;
  const tentativas: Record<string, number> = {};

  await page.route("**/rest/v1/**", async (route: Route) => {
    const req = route.request();
    const tabela = tabelaDaUrl(req.url());
    const json = (corpo: unknown, status = 200) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify(corpo) });

    if (req.method() === "GET") {
      const atrasaEsta = opcoes.atrasoGet
        && (!opcoes.atrasarSomente || opcoes.atrasarSomente.includes(tabela));
      if (atrasaEsta) await new Promise((r) => setTimeout(r, opcoes.atrasoGet));
      return json(armazem[tabela] ?? TABELAS[tabela] ?? []);
    }

    tentativas[tabela] = (tentativas[tabela] ?? 0) + 1;
    if (recusando && tabela === recusando) {
      // Formato de erro do PostgREST: é o que `upsertEmpresa` vê e propaga.
      return json({ message: `column "nome" of relation "${tabela}" does not exist`, code: "42703" }, 400);
    }

    if (req.method() === "DELETE") {
      const id = req.url().match(/id=eq\.([^&]+)/)?.[1];
      if (id && armazem[tabela]) armazem[tabela] = armazem[tabela].filter((r) => r.id !== decodeURIComponent(id));
      return json([], 204);
    }

    // upsert: ecoa o payload com id, que é o que `.select().single()` espera
    let enviado: Record<string, unknown> = {};
    try {
      const bruto = JSON.parse(req.postData() || "{}");
      enviado = Array.isArray(bruto) ? (bruto[0] ?? {}) : bruto;
    } catch { /* corpo não-JSON */ }
    const linha = { id: enviado.id ?? "30000000-0000-4000-8000-000000000001", ...enviado };

    if (armazem[tabela]) {
      armazem[tabela] = [...armazem[tabela].filter((r) => r.id !== linha.id), linha];
    }
    return json(linha);
  });

  // As server functions de admin e de IA não são alvo destes testes.
  await page.route("**/_serverFn/**", (route: Route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: "[]" }),
  );
  await page.route("**/storage/v1/**", (route: Route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: "[]" }),
  );

  return {
    recusarEscritaEm: (tabela) => { recusando = tabela; },
    tentativasDeEscrita: (tabela) => tentativas[tabela] ?? 0,
  };
}

/**
 * Instala as interceptações e entra pelo formulário real de /login.
 * Ao voltar, o PontoApp está montado e os dados já carregaram.
 */
export async function entrar(page: Page, opcoes: OpcoesHarness = {}): Promise<ControleHarness> {
  const controle = await instalarInterceptacoes(page, opcoes);
  await page.goto("/login");
  await page.getByPlaceholder("E-mail").fill(EMAIL);
  await page.getByPlaceholder("Senha").fill(SENHA);
  await page.getByRole("button").filter({ hasText: /entrar|acessar/i }).first().click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 20_000 });
  await page.getByRole("heading", { level: 2 }).first().waitFor({ timeout: 20_000 });
  return controle;
}
