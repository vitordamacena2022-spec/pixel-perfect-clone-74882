/*
 * Filtros de busca salvos, por painel — a parte que é só regra.
 *
 * A busca em Arquivos varre o acervo inteiro. Quem trabalha no RH procura quase
 * sempre dentro de "Recursos Humanos", e pagava o preço de varrer o resto a
 * cada pesquisa. Um filtro salvo deixa o recorte pronto.
 *
 * `modulo` usa o mesmo vocabulário de `permissoes.modulo` — é ele que liga o
 * filtro a quem vai usá-lo, e é ele que a RLS cobra na leitura.
 *
 * Nada aqui importa o cliente do Supabase, de propósito: quem fala com o banco
 * é `filtros.repo.ts`. Assim estas regras são testáveis sem rede nenhuma.
 */

export type TipoFiltro = "todos" | "folder" | "file";
export type PeriodoFiltro = "todos" | "7" | "30" | "365";

export type FiltroArquivos = {
  id: string;
  nome: string;
  modulo: string;
  /** Pasta onde a busca começa. Vazio = da raiz. */
  pasta: string;
  tipo: TipoFiltro;
  /** Extensões separadas por vírgula, como se digita na tela. */
  ext: string;
  periodo: PeriodoFiltro;
  padrao: boolean;
  ordem: number;
};

export const MODULOS_FILTRO = [
  { key: "rh", nome: "Recursos Humanos" },
  { key: "fiscal", nome: "Fiscal" },
  { key: "contabil", nome: "Contábil" },
  { key: "arquivos", nome: "Arquivos" },
] as const;

export const rotuloModulo = (k: string) =>
  MODULOS_FILTRO.find((m) => m.key === k)?.nome || k;

/** Filtro em branco, para o formulário de cadastro partir daqui. */
export const filtroVazio = (modulo = "rh"): Omit<FiltroArquivos, "id"> => ({
  nome: "", modulo, pasta: "", tipo: "todos", ext: "", periodo: "todos", padrao: false, ordem: 0,
});

/** Normaliza a linha do banco. Leitura defensiva: coluna nova pode não existir ainda. */
export function filtroDaLinha(r: any): FiltroArquivos {
  return {
    id: r.id,
    nome: r.nome || "",
    modulo: r.modulo || "",
    pasta: r.pasta || "",
    tipo: (r.tipo || "todos") as TipoFiltro,
    ext: r.ext || "",
    periodo: String(r.periodo ?? "todos") as PeriodoFiltro,
    padrao: !!r.padrao,
    ordem: r.ordem ?? 0,
  };
}

/** Tira barras das pontas: "/RH/" e "RH" têm de virar a mesma pasta. */
export const normalizarPasta = (p: string) => String(p ?? "").replace(/^\/+|\/+$/g, "").trim();

/**
 * O filtro que deve vir pré-selecionado para este usuário.
 *
 * Entre os módulos a que ele pertence, vale o primeiro da ordem de
 * `MODULOS_FILTRO` que tenha um padrão — assim quem é só do RH cai no filtro do
 * RH sem escolher nada, e quem acumula setores tem um resultado previsível em
 * vez de depender da ordem em que o banco devolveu as linhas.
 */
export function filtroPadraoDe(filtros: FiltroArquivos[], modulos: string[]): FiltroArquivos | null {
  const meus = new Set(modulos);
  for (const m of MODULOS_FILTRO) {
    if (!meus.has(m.key)) continue;
    const achado = filtros.find((f) => f.modulo === m.key && f.padrao);
    if (achado) return achado;
  }
  return filtros.find((f) => f.padrao) || null;
}
