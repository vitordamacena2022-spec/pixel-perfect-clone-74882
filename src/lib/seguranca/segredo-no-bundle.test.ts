import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";

/*
 * A chave secreta não pode chegar ao navegador.
 *
 * `SUPABASE_SERVICE_ROLE_KEY` ignora todo o RLS: se ela entrar no pacote que o
 * navegador baixa, qualquer visitante lê e escreve o banco inteiro. E o caminho
 * para isso acontecer é curto — basta um `import` de `client.server.ts` num
 * arquivo que também roda no cliente. O próprio arquivo avisa:
 *
 *   "Top-level import is safe only in other .server.ts modules — route files
 *    and *.functions.ts ship to the client bundle."
 *
 * Um aviso em comentário depende de alguém ler. Este teste não.
 *
 * Procura o PADRÃO de uma chave real (prefixo + corpo), não o prefixo solto:
 * o próprio supabase-js carrega a string "sb_secret_" para conferir formato de
 * chave, e confundir as duas coisas daria alarme falso a cada build. Isso já
 * aconteceu uma vez, e é por isso que a distinção está escrita aqui.
 */

const BUNDLE = ".output/public";
const SEGREDO = /sb_secret_[A-Za-z0-9_-]{20,}/;
/** Formato antigo: JWT com `"role":"service_role"` no corpo, que vem em base64. */
const SEGREDO_LEGADO = /service_role["'\s:]+.{0,40}eyJ[A-Za-z0-9_-]{20,}/;

function arquivosDe(dir: string): string[] {
  const saida: string[] = [];
  for (const nome of readdirSync(dir)) {
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) saida.push(...arquivosDe(caminho));
    else if (/\.(js|mjs|cjs|html|json|map|txt)$/i.test(nome)) saida.push(caminho);
  }
  return saida;
}

describe("nada de segredo no pacote que vai ao navegador", () => {
  /*
   * O teste roda contra o build. Sem build ele não tem o que olhar — e falhar
   * por isso viraria ruído em toda máquina que não acabou de compilar. Rode
   * `npm run build` antes para valer.
   */
  const temBuild = existsSync(BUNDLE);

  it.skipIf(!temBuild)("a chave service_role não aparece em nenhum arquivo público", () => {
    const suspeitos: string[] = [];
    for (const arq of arquivosDe(BUNDLE)) {
      const conteudo = readFileSync(arq, "utf8");
      if (SEGREDO.test(conteudo) || SEGREDO_LEGADO.test(conteudo)) suspeitos.push(arq);
    }
    expect(suspeitos, `chave secreta encontrada em: ${suspeitos.join(", ")}`).toEqual([]);
  });

  it("o padrão distingue chave de verdade do prefixo que o supabase-js carrega", () => {
    // O que o bundle legitimamente contém: o literal usado para conferir formato.
    expect(SEGREDO.test('e.startsWith("sb_secret_")')).toBe(false);
    expect(SEGREDO.test("const P = `sb_secret_`;")).toBe(false);
    // O que jamais pode aparecer: prefixo com corpo.
    expect(SEGREDO.test("sb_secret_WreZL7B4nPbp72DqSYoJUw_WqtY5jPm")).toBe(true);
  });

  it("a chave publicável não é procurada — ela é pública por construção", () => {
    // Registrado de propósito: `sb_publishable_` VAI ao navegador, e deve ir.
    // Quem protege o dado nesse caso é o RLS, não o sigilo da chave.
    expect(SEGREDO.test("sb_publishable_QPBmF6tBsV7RGumHnwTlzQ_v4Crc9YH")).toBe(false);
  });
});
