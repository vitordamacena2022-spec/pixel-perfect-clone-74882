import { supabase } from "@/integrations/supabase/client";
import { OCORRENCIAS, OC_ZERA, setRubricasGlobais, type RubricaGlobal } from "./calculo";

export type Rubrica = RubricaGlobal & { clt: boolean };

/*
 * As rubricas são dado do escritório e moram no Supabase.
 *
 * Antes ficavam só no localStorage, mas o id da rubrica é gravado dentro da
 * ficha — e a ficha mora no banco. Os dois não viajavam juntos: uma rubrica
 * criada num computador não existia no outro, e a mesma ficha apurava diferente
 * em cada máquina (o dia abonado num virava falta de 8h no outro).
 *
 * O localStorage continua, mas só como cache: serve a primeira pintura e o
 * modo offline, do mesmo jeito que empresas e fichas já fazem.
 */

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

const normalizar = (arr: unknown): Rubrica[] =>
  (Array.isArray(arr) ? arr : [])
    .filter((r: any) => r && typeof r.id === "string" && typeof r.nome === "string")
    .map((r: any) => ({
      id: r.id,
      nome: String(r.nome),
      efeito: r.efeito === "abona" ? "abona" : "desconta",
      clt: !!r.clt,
    }));

/** Cache local. Síncrono, para a tela pintar antes da resposta do banco. */
export function carregarRubricas(): Rubrica[] {
  if (typeof window === "undefined") return rubricasPadrao();
  try {
    const cru = window.localStorage.getItem(KEY);
    if (!cru) return rubricasPadrao();
    const lista = normalizar(JSON.parse(cru));
    return lista.length ? lista : rubricasPadrao();
  } catch { return rubricasPadrao(); }
}

function guardarCache(lista: Rubrica[]) {
  try { window.localStorage.setItem(KEY, JSON.stringify(lista)); } catch { /* ignora */ }
}

/** Publica a lista no registro usado pela apuração (calculo.ts). */
export function aplicarRubricas(lista: Rubrica[]) {
  setRubricasGlobais(lista.map(({ id, nome, efeito }) => ({ id, nome, efeito })));
}

/**
 * Lê do banco. Na primeira vez sobe o que existir no cache local deste
 * navegador, para as rubricas criadas antes desta mudança não se perderem.
 */
export async function carregarRubricasDoBanco(): Promise<Rubrica[]> {
  const { data, error } = await supabase.from("rubricas").select("*").order("ordem").order("nome");
  if (error) throw error;

  const doBanco = normalizar(data);
  if (doBanco.length) {
    guardarCache(doBanco);
    aplicarRubricas(doBanco);
    return doBanco;
  }

  // Tabela vazia: semeia com o que este navegador tinha, ou com as da CLT.
  const local = carregarRubricas();
  await salvarRubricasNoBanco(local);
  return local;
}

/**
 * Grava a lista inteira: insere/atualiza o que está nela e apaga o que saiu.
 * Substituir tudo é mais simples que um diff e a lista é curta.
 */
export async function salvarRubricasNoBanco(lista: Rubrica[]): Promise<void> {
  guardarCache(lista);
  aplicarRubricas(lista);

  const linhas = lista.map((r, i) => ({
    id: r.id, nome: r.nome, efeito: r.efeito, clt: r.clt, ordem: i + 1,
  }));

  if (linhas.length) {
    const { error } = await supabase.from("rubricas").upsert(linhas);
    if (error) throw error;
  }

  const { data: todas, error: e2 } = await supabase.from("rubricas").select("id");
  if (e2) throw e2;
  const manter = new Set(lista.map((r) => r.id));
  const remover = (todas || []).map((r: any) => r.id).filter((id: string) => !manter.has(id));
  if (remover.length) {
    const { error: e3 } = await supabase.from("rubricas").delete().in("id", remover);
    if (e3) throw e3;
  }
}

/** Compatibilidade: grava só no cache. Use salvarRubricasNoBanco para persistir. */
export function salvarRubricas(lista: Rubrica[]) {
  guardarCache(lista);
  aplicarRubricas(lista);
}

export function novaRubricaId() {
  return `rb_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
