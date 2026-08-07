/**
 * Limpa o espaço invisível de um nome digitado.
 *
 * "The Best " e "The Best" são a mesma empresa para quem lê e duas para o
 * computador: ordenam em lugares diferentes, não casam numa busca exata, e a
 * diferença não aparece na tela. Já aconteceu no cadastro real — uma das três
 * "The Best" tinha um espaço sobrando no fim e ninguém tinha como perceber.
 *
 * Apara as pontas e reduz qualquer sequência de espaços do meio a um só, o que
 * cobre também o espaço duplo de quem digita rápido. Não mexe em maiúsculas:
 * "The Best" e "The best" são decisão de quem cadastra, não erro de digitação.
 */
export const limparNome = (v: unknown): string =>
  String(v ?? "").replace(/\s+/g, " ").trim();

/**
 * Compara dois nomes como uma pessoa compararia.
 *
 * Ignora espaço sobrando, maiúsculas e acento — serve para avisar sobre nome
 * repetido no cadastro, onde "Padrão" e "padrao" digitados por duas pessoas
 * diferentes são, na prática, a mesma coisa.
 */
export const mesmoNome = (a: unknown, b: unknown): boolean =>
  limparNome(a).localeCompare(limparNome(b), "pt-BR", { sensitivity: "base" }) === 0;

/**
 * Ordena empresas de modo que as do mesmo grupo fiquem juntas.
 *
 * A lista vem ordenada por nome, então três "The Best" e uma "Passos" — mesmo
 * dono — caem espalhadas e nem vizinhas ficam. Aqui o grupo manda primeiro, o
 * nome desempata, e quem não tem grupo vai para o fim: são as empresas soltas,
 * e misturá-las no meio esconderia onde cada grupo termina.
 *
 * Não filtra nada e não perde ninguém — só troca a ordem.
 */
export function ordenarPorGrupo<T extends { nome?: string; grupoId?: string | null }>(
  empresas: T[],
  grupos: { id: string; nome: string }[],
): T[] {
  const nomeDoGrupo = (id?: string | null) => grupos.find((g) => g.id === id)?.nome ?? "";
  return [...(empresas || [])].sort((a, b) => {
    const ga = nomeDoGrupo(a.grupoId), gb = nomeDoGrupo(b.grupoId);
    if (!!ga !== !!gb) return ga ? -1 : 1;      // com grupo antes de sem grupo
    if (ga !== gb) return ga.localeCompare(gb, "pt-BR");
    return String(a.nome ?? "").localeCompare(String(b.nome ?? ""), "pt-BR");
  });
}
