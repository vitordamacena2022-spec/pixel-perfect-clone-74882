import { OCORRENCIAS, OC_ZERA, setRubricasGlobais, type RubricaGlobal } from "./calculo";

export type Rubrica = RubricaGlobal & { clt: boolean };

const KEY = "cp_rubricas";

/** Lista padrão: as rubricas da CLT, com o efeito real de cada uma. */
export function rubricasPadrao(): Rubrica[] {
  return OCORRENCIAS.filter(Boolean).map((o) => ({
    id: o,
    nome: o,
    efeito: OC_ZERA.has(o) ? "abona" : "desconta",
    clt: true,
  }));
}

export function carregarRubricas(): Rubrica[] {
  if (typeof window === "undefined") return rubricasPadrao();
  try {
    const cru = window.localStorage.getItem(KEY);
    if (!cru) return rubricasPadrao();
    const arr = JSON.parse(cru);
    if (!Array.isArray(arr) || !arr.length) return rubricasPadrao();
    return arr
      .filter((r: any) => r && typeof r.id === "string" && typeof r.nome === "string")
      .map((r: any) => ({
        id: r.id,
        nome: String(r.nome),
        efeito: r.efeito === "abona" ? "abona" : "desconta",
        clt: !!r.clt,
      }));
  } catch { return rubricasPadrao(); }
}

export function salvarRubricas(lista: Rubrica[]) {
  try { window.localStorage.setItem(KEY, JSON.stringify(lista)); } catch { /* ignora */ }
  aplicarRubricas(lista);
}

/** Publica a lista no registro usado pela apuração (calculo.ts). */
export function aplicarRubricas(lista: Rubrica[]) {
  setRubricasGlobais(lista.map(({ id, nome, efeito }) => ({ id, nome, efeito })));
}

export function novaRubricaId() {
  return `rb_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
