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
