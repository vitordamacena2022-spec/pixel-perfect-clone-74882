/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useMemo, useRef } from "react";
import { Link } from "@tanstack/react-router";
import * as XLSX from "xlsx";
import {
  Building2, Plus, Trash2, Pencil, Camera, Loader2, AlertTriangle,
  CheckCircle2, FileDown, ChevronLeft, X, CalendarDays, RotateCcw, Lock,
  Moon, Sun, Users, ChevronDown, Receipt, Calculator, FileText, PanelLeft, PanelLeftClose,
  LayoutDashboard, Search, CalendarCheck, Database, FileSpreadsheet, Upload, Download, Wand2, CalendarX, History, Landmark, Percent, Tractor, Key, FolderOpen
} from "lucide-react";
import { PONTO_CSS } from "@/lib/ponto/styles";
// A lista de ocorrências e o conjunto que zera o dia moram em calculo.ts, junto
// com a apuração que os consome. Esta tela mantinha uma cópia idêntica — duas
// fontes para a mesma regra, que divergiriam no primeiro cadastro novo.
import { OCORRENCIAS, OC_ZERA, GRUPOS_OCORRENCIA, rotuloOcorrencia, ocorrenciaAbona, digitarHora, digitarDuracao, minutosDeDuracao } from "@/lib/ponto/calculo";
/*
 * A apuração saiu daqui para `apuracao-tela.ts` sem uma vírgula mudada.
 *
 * Ela morava neste arquivo, não exportada — logo, sem um único teste, apesar de
 * ser por onde passam a grade, o fechamento do mês e o recibo. Os 75 testes de
 * `lib/ponto` exercitavam a OUTRA `calcDia`, a de `calculo.ts`, que não roda em
 * lugar nenhum. Mover foi o que tornou possível travar o comportamento atual.
 */
import { pad2, parseTime, normTime, fmtHM, calcDia } from "@/lib/ponto/apuracao-tela";
import { limparNome, mesmoNome, ordenarPorGrupo } from "@/lib/ponto/texto";
import { carregarRubricas, carregarRubricasDoBanco, salvarRubricas, salvarRubricasNoBanco, aplicarRubricas, rubricasPadrao, novaRubricaId, type Rubrica } from "@/lib/ponto/rubricas";
import type { OcorrenciaEmpresa } from "@/lib/ponto/types";
import { baixarReciboPDF, type ReciboDados } from "@/lib/ponto/recibo-pdf";
import { listEmpresas, listFichas, parseSalario, listGrupos, upsertGrupo, normStatus } from "@/lib/ponto/repo";
import type { Grupo, StatusFuncionario } from "@/lib/ponto/types";
import { syncEmpresasDelta, syncFichasDelta, uuid } from "@/lib/ponto/sync";
import { lerCartaoIA as lerCartaoIAServer } from "@/lib/ponto/ia.functions";
import { usePermissoes, podeVer as canSee, pode } from "@/lib/permissions/usePermissoes";
import UsuariosAdmin from "@/components/UsuariosAdmin";
import { UserCog } from "lucide-react";
import { CardRecolhivel, PassoResumo, BarraSticky, DrawerLateral, EstadoVazio } from "@/components/ui-ponto";
import { useTheme } from "@/lib/theme";
import ArquivosView from "@/components/ArquivosView";
import FiltrosArquivosConfig from "@/components/FiltrosArquivosConfig";
// CampoDuracao saiu deste arquivo para um próprio: a calculadora avulsa também
// o usa, e importá-lo de volta daqui criaria um ciclo entre os dois.
import { CampoDuracao } from "@/components/CampoDuracao";
import CalculadoraFolha from "@/components/CalculadoraFolha";
import { autoSalvar, xlsxBlob } from "@/lib/arquivos/storage";

/* ================= HELPERS ================= */
const MESES = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
const SEM = ["dom","seg","ter","qua","qui","sex","sáb"];
const UFS = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"];

const ROTULO_STATUS: Record<StatusFuncionario, string> = {
  ativo: "ativo",
  temporario: "temporário",
  inativo: "inativo",
};
/**
 * Quem aparece nos seletores de trabalho.
 *
 * O filtro fica AQUI, na renderização, e nunca em `repo.ts`: tirar o inativo do
 * modelo faria toda ficha histórica de desligado perder o vínculo e passar a
 * dizer "selecione o funcionário" num mês fechado legítimo.
 */
const ativos = (fs: any[]) => (fs || []).filter((f) => normStatus(f?.status) !== "inativo");

function easter(y: number) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4,
    f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30,
    i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7,
    m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31),
    da = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, mo - 1, da);
}
function holidaysFor(mes: number, ano: number, emp: any) {
  const map: any = {};
  const add = (d: number, m: number, nome: string) => { if (m === mes) map[d] = nome; };
  add(1, 1, "Confraternização Universal"); add(21, 4, "Tiradentes"); add(1, 5, "Dia do Trabalho");
  add(7, 9, "Independência"); add(12, 10, "N. Sra. Aparecida"); add(2, 11, "Finados");
  add(15, 11, "Proclamação da República"); add(25, 12, "Natal");
  if (ano >= 2024) add(20, 11, "Consciência Negra (nacional)");
  const p = easter(ano);
  const off = (n: number) => new Date(p.getFullYear(), p.getMonth(), p.getDate() + n);
  const ss = off(-2); add(ss.getDate(), ss.getMonth() + 1, "Sexta-feira Santa");
  if (emp?.corpus !== false) { const cc = off(60); add(cc.getDate(), cc.getMonth() + 1, "Corpus Christi"); }
  if (emp?.carnaval) { const c1 = off(-48), c2 = off(-47); add(c1.getDate(), c1.getMonth() + 1, "Carnaval"); add(c2.getDate(), c2.getMonth() + 1, "Carnaval"); }
  (emp?.feriadosExtras || []).forEach((f: any) => add(+f.dia, +f.mes, f.nome || "Feriado local"));
  return map;
}
const diasNoMes = (m: number, a: number) => new Date(a, m, 0).getDate();

/* ================= STORAGE (localStorage) ================= */
function stGet<T = any>(key: string, fb: T): T {
  try {
    if (typeof window === "undefined") return fb;
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fb;
  } catch { return fb; }
}
function stSet(key: string, val: any) {
  try { if (typeof window !== "undefined") window.localStorage.setItem(key, JSON.stringify(val)); }
  catch (e) { console.error("storage", e); }
}

/* ================= MIGRAÇÕES ================= */
const SCHEMA_VERSAO = 2;
const migrarEmpresa = (e: any) => ({
  cidade: "", uf: "MT", jSem: 8, jSex: 8, jSab: 4, tol: 10, corpus: true, carnaval: false,
  ...e,
  feriadosExtras: Array.isArray(e?.feriadosExtras) ? e.feriadosExtras : [],
  setores: Array.isArray(e?.setores) ? e.setores : [],
  funcionarios: Array.isArray(e?.funcionarios) ? e.funcionarios : [],
});
const migrarFicha = (fx: any) => ({
  funcionarioId: "", funcionario: "", status: "rascunho", fechadaEm: null,
  ...fx,
  setor: typeof fx?.setor === "string" ? fx.setor : "",
  dias: fx?.dias && typeof fx.dias === "object" ? fx.dias : {},
  obs: Array.isArray(fx?.obs) ? fx.obs : [],
  jornada: { sem: 8, sex: 8, sab: 4, tol: 10, confirmada: false, ...(fx?.jornada || {}) },
});

/* ================= IA — LEITURA DO CARTÃO ================= */
async function lerCartaoIA(fotos: any[], mes: number, ano: number) {
  try {
    return await lerCartaoIAServer({ data: { fotos: fotos.map((f) => f.b64), mes, ano } });
  } catch (e: any) {
    /*
     * NÃO reescreva a mensagem do servidor. Repasse.
     *
     * Aqui havia um `if (/rate_limit|429|Limite/i.test(msg))` que SUBSTITUÍA o
     * texto inteiro por "Limite de leituras por minuto atingido. Aguarde um
     * instante e tente de novo.".
     *
     * O efeito era pior do que perder detalhe. O servidor passou a explicar
     * qual cota do Google estourou, e a explicação era descartada no último
     * metro — sempre. A tela mostrava a MESMA frase antes e depois de cada
     * correção, então nem o escritório nem eu tínhamos como saber se alguma
     * mudança havia surtido efeito. Três rodadas de conserto foram gastas
     * adivinhando, e a causa real — `limit: 0` no gemini-2.5-pro, ou seja,
     * modelo sem faixa gratuita — estava escrita no texto engolido desde o
     * primeiro dia.
     *
     * Note que o filtro casava com a própria palavra "limite" da mensagem nova,
     * então quanto melhor o servidor explicava, mais garantido era o silêncio.
     */
    const msg = String(e?.message || e || "").trim();
    throw new Error(msg || "Falha ao ler o cartão pela IA.");
  }
}

function fecharAberto(s: string) {
  const pilha: string[] = []; let emStr = false, esc = false;
  for (const ch of s) {
    if (esc) { esc = false; continue; }
    if (ch === "\\") { esc = true; continue; }
    if (ch === '"') { emStr = !emStr; continue; }
    if (emStr) continue;
    if (ch === "{") pilha.push("}");
    else if (ch === "[") pilha.push("]");
    else if (ch === "}" || ch === "]") pilha.pop();
  }
  let out = s;
  if (emStr) out += '"';
  out = out.replace(/,\s*$/, "");
  return out + pilha.reverse().join("");
}
function repararJSON(s: string): any {
  for (let corte = s.length; corte > 1;) {
    const i = s.lastIndexOf("}", corte - 1);
    const k = s.lastIndexOf("]", corte - 1);
    const fim = Math.max(i, k);
    if (fim <= 0) break;
    try { return JSON.parse(fecharAberto(s.slice(0, fim + 1))); } catch { corte = fim; }
  }
  throw new Error("A resposta da leitura veio corrompida. Tente ler de novo ou preencha manualmente.");
}
function autoContraste(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // esticamento de histograma em escala de cinza (percentil 2%/98%) + leve realce
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const hist = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) {
    const y = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) | 0;
    hist[y]++;
  }
  const total = w * h;
  const lo = total * 0.02, hi = total * 0.98;
  let acc = 0, minY = 0, maxY = 255;
  for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc >= lo) { minY = i; break; } }
  acc = 0;
  for (let i = 255; i >= 0; i--) { acc += hist[i]; if (acc >= total - hi) { maxY = i; break; } }
  if (maxY - minY < 30) return; // imagem já sem contraste utilizável
  const scale = 255 / (maxY - minY);
  for (let i = 0; i < d.length; i += 4) {
    for (let k = 0; k < 3; k++) {
      const v = (d[i + k] - minY) * scale;
      d[i + k] = v < 0 ? 0 : v > 255 ? 255 : v;
    }
  }
  ctx.putImageData(img, 0, 0);
}
function redimensionar(file: File): Promise<{dataUrl: string; b64: string; name: string}> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => {
        const MAX = 2400;
        const sc = Math.min(1, MAX / Math.max(img.width, img.height));
        const w = Math.round(img.width * sc), h = Math.round(img.height * sc);
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        const ctx = c.getContext("2d")!;
        // filtro nativo: contraste + leve nitidez via saturação reduzida (fotos de cartão são preto/branco)
        try { (ctx as any).filter = "contrast(1.2) brightness(1.05) saturate(0.6)"; } catch {}
        ctx.drawImage(img, 0, 0, w, h);
        try { (ctx as any).filter = "none"; } catch {}
        try { autoContraste(ctx, w, h); } catch {}
        const dataUrl = c.toDataURL("image/jpeg", 0.9);
        res({ dataUrl, b64: dataUrl.split(",")[1], name: file.name });
      };
      img.onerror = () => rej(new Error(`Não consegui abrir "${file.name}". Use JPG ou PNG.`));
      img.src = r.result as string;
    };
    r.onerror = () => rej(new Error("Falha ao ler o arquivo."));
    r.readAsDataURL(file);
  });
}

/* PDF → imagens (uma por página), mesmo pré-processamento das fotos */
async function pdfParaFotos(file: File, max: number): Promise<{dataUrl: string; b64: string; name: string}[]> {
  // O build legado inclui os polyfills do PDF.js e continua abrindo PDFs em
  // navegadores corporativos que não acompanham as APIs do build moderno.
  const pdfjs: any = await import("pdfjs-dist/legacy/build/pdf.mjs");
  try {
    const worker = await import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url");
    pdfjs.GlobalWorkerOptions.workerSrc = (worker as any).default;
  } catch {
    throw new Error("Não consegui carregar o leitor de PDF. Atualize a página e tente novamente.");
  }
  let doc: any;
  let loadingTask: any;
  try {
    loadingTask = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
    doc = await loadingTask.promise;
  } catch (erro: any) {
    if (erro?.name === "PasswordException") {
      throw new Error(`O PDF "${file.name}" está protegido por senha. Salve uma cópia sem senha e tente novamente.`);
    }
    if (erro?.name === "InvalidPDFException" || erro?.name === "MissingPDFException") {
      throw new Error(`O arquivo "${file.name}" não é um PDF válido ou está corrompido.`);
    }
    throw new Error(`Não consegui abrir o PDF "${file.name}". Tente salvar uma nova cópia do arquivo.`);
  }
  const out: {dataUrl: string; b64: string; name: string}[] = [];
  try {
    const n = Math.min(doc.numPages, Math.max(1, max));
    for (let p = 1; p <= n; p++) {
      const page = await doc.getPage(p);
      const base = page.getViewport({ scale: 1 });
      const scale = Math.min(3, 2400 / Math.max(base.width, base.height));
      const vp = page.getViewport({ scale });
      const c = document.createElement("canvas");
      c.width = Math.round(vp.width); c.height = Math.round(vp.height);
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, c.width, c.height);
      await page.render({ canvas: c, canvasContext: ctx, viewport: vp } as any).promise;
      try { autoContraste(ctx, c.width, c.height); } catch { /* imagem sem contraste utilizável */ }
      const dataUrl = c.toDataURL("image/jpeg", 0.9);
      out.push({ dataUrl, b64: dataUrl.split(",")[1], name: `${file.name} — p.${p}` });
      page.cleanup();
    }
  } finally {
    await loadingTask.destroy();
  }
  if (!out.length) throw new Error(`O PDF "${file.name}" não tem páginas legíveis.`);
  return out;
}
const ehPDF = (f: File) => f.type === "application/pdf" || /\.pdf$/i.test(f.name);
async function arquivoParaFotos(file: File, max: number) {
  if (ehPDF(file)) return await pdfParaFotos(file, max);
  return [await redimensionar(file)];
}
/* lê vários arquivos (imagem ou PDF) respeitando o limite de páginas/fotos */
async function arquivosParaFotos(files: File[], restante: number) {
  const out: any[] = [];
  for (const file of files) {
    if (out.length >= restante) break;
    const novos = await arquivoParaFotos(file, restante - out.length);
    out.push(...novos.slice(0, restante - out.length));
  }
  return out;
}

/* ================= FICHA VAZIA ================= */
const novaFicha = (emp: any): any => {
  // `ativos()` aqui pelo mesmo motivo do seletor de lançamento: a lista vem
  // ordenada por nome, então bastava o desligado ser o primeiro alfabeticamente
  // para toda ficha nova nascer no nome dele. O handler de troca de empresa já
  // fazia certo — era a mesma decisão resolvida de dois jeitos no mesmo arquivo.
  const fu = (emp?.funcionarios || []).filter((f: any) => normStatus(f?.status) !== "inativo")[0];
  return {
    id: uuid(), empresaId: emp?.id || "",
    funcionarioId: fu?.id || "", funcionario: fu?.nome || "",
    setor: "",
    mes: new Date().getMonth() === 0 ? 12 : new Date().getMonth(),
    ano: new Date().getMonth() === 0 ? new Date().getFullYear() - 1 : new Date().getFullYear(),
    jornada: { sem: fu?.jSem ?? emp?.jSem ?? 8, sex: fu?.jSex ?? emp?.jSex ?? emp?.jSem ?? 8, sab: fu?.jSab ?? emp?.jSab ?? 4, tol: fu?.tol ?? emp?.tol ?? 10, confirmada: false },
    dias: {}, obs: [], status: "rascunho", fechadaEm: null
  };
};

/* ================= DSR (provisório) ================= */
const DSR_FORMULA_OFICIAL = false;
function calcularDSR({ base, salario, diasUteis, diasDescanso }: any) {
  const bs = +(base ?? salario) || 0, du = +diasUteis || 0, dd = +diasDescanso || 0;
  if (du <= 0) return { valor: 0, provisorio: !DSR_FORMULA_OFICIAL, detalhe: "dias úteis inválidos" };
  const valor = (bs / du) * dd;
  return { valor, provisorio: !DSR_FORMULA_OFICIAL, detalhe: `${du} dias úteis · ${dd} descansos` };
}
const brlPrec = (v: any, casas = 2) => (+v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: casas, maximumFractionDigits: casas });
const brl = (v: any) => brlPrec(v, 2);

/* Escapa texto para interpolação em HTML. Necessário no preview de recibo, que é
   escrito com document.write numa janela de MESMA ORIGEM: sem escape, um nome de
   funcionário contendo <img onerror=...> executa script com acesso ao token de
   sessão guardado no localStorage. O PDF gerado por jsPDF não tem esse problema. */
const esc = (v: any): string =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const JORNADA_MENSAL_PADRAO = 220;
const valorMinutoPorSalario = (salario: any) => {
  const sal = parseSalario(salario) ?? 0;
  return sal > 0 ? sal / JORNADA_MENSAL_PADRAO / 60 : 0;
};
const valorDiariaPorSalario = (salario: any) => {
  const sal = parseSalario(salario) ?? 0;
  return sal > 0 ? (sal / 30).toFixed(2) : "";
};

/* ============ SEED — Lucky Star ============ */
const SEED_LUCKY_EMPRESA = {
  id: "e_luckystar", nome: "Lucky Star", cidade: "", uf: "MT",
  jSem: 8, jSex: 8, jSab: 4, tol: 10, corpus: true, carnaval: false, feriadosExtras: [], setores: ["Loja", "Cozinha", "Administrativo"],
  funcionarios: [
    { id: "u_estela", nome: "Estela Martins", jSem: 8, jSex: 8, jSab: 4, tol: 10 },
    { id: "u_luzineide", nome: "Luzineide", jSem: 8, jSex: 8, jSab: 4, tol: 10 },
    { id: "u_ademilson", nome: "Ademilson Martins", jSem: 9, jSex: 8, jSab: 0, tol: 10 },
    { id: "u_elian", nome: "Elian Haschel", jSem: 9, jSex: 8, jSab: 0, tol: 10 }
  ]
};

/* ================= MINI-CALCULADORA ================= */
function MiniCalc({ calc, setCalc }: any) {
  const entrar = (d: string) => setCalc((c: any) => {
    if (c.novo) return { ...c, tela: d === "." ? "0." : d, novo: false };
    if (d === "." && c.tela.includes(".")) return c;
    return { ...c, tela: c.tela.length < 14 ? (c.tela === "0" && d !== "." ? d : c.tela + d) : c.tela };
  });
  const aplicar = (a: number, b: number, op: string) => {
    if (op === "+") return a + b; if (op === "-") return a - b;
    if (op === "*") return a * b; if (op === "/") return b === 0 ? a : a / b;
    return b;
  };
  const operar = (op: string) => setCalc((c: any) => {
    const atual = parseFloat(c.tela) || 0;
    if (c.acc == null) return { ...c, acc: atual, op, novo: true };
    if (c.novo) return { ...c, op };
    const r = aplicar(c.acc, atual, c.op);
    return { ...c, tela: String(r), acc: r, op, novo: true };
  });
  const igual = () => setCalc((c: any) => {
    if (c.op == null || c.acc == null) return { ...c, novo: true };
    const r = aplicar(c.acc, parseFloat(c.tela) || 0, c.op);
    return { ...c, tela: String(Math.round(r * 100) / 100), acc: null, op: null, novo: true };
  });
  const limpar = () => setCalc((c: any) => ({ ...c, tela: "0", acc: null, op: null, novo: true }));
  const B = ({ children, onClick, cls }: any) => <button type="button" className={`mc-btn ${cls || ""}`} onClick={onClick}>{children}</button>;
  return (
    <div className="minicalc">
      <div className="mc-tela">{calc.tela}</div>
      <div className="mc-grid">
        <B cls="mc-fn" onClick={limpar}>C</B>
        <B cls="mc-fn" onClick={() => setCalc((c: any) => ({ ...c, tela: c.tela.length > 1 ? c.tela.slice(0, -1) : "0", novo: c.tela.length <= 1 }))}>⌫</B>
        <B cls="mc-op" onClick={() => operar("/")}>÷</B>
        <B cls="mc-op" onClick={() => operar("*")}>×</B>
        <B onClick={() => entrar("7")}>7</B><B onClick={() => entrar("8")}>8</B><B onClick={() => entrar("9")}>9</B>
        <B cls="mc-op" onClick={() => operar("-")}>−</B>
        <B onClick={() => entrar("4")}>4</B><B onClick={() => entrar("5")}>5</B><B onClick={() => entrar("6")}>6</B>
        <B cls="mc-op" onClick={() => operar("+")}>+</B>
        <B onClick={() => entrar("1")}>1</B><B onClick={() => entrar("2")}>2</B><B onClick={() => entrar("3")}>3</B>
        <B cls="mc-eq" onClick={igual}>=</B>
        <B onClick={() => entrar("0")}>0</B><B onClick={() => entrar(".")}>,</B>
      </div>
    </div>
  );
}

/* ================= APP ================= */
export default function PontoApp(_props: { userEmail?: string }) {
  const perms = usePermissoes();
  const canSeeRh = canSee(perms, "rh");
  const isAdminGeral = perms.adminGeral;
  const canEmpCriar = pode(perms, "empresa.criar");
  const canEmpEditar = pode(perms, "empresa.editar");
  const canEmpExcluir = pode(perms, "empresa.excluir");
  const canFuncCriar = pode(perms, "funcionario.criar");
  const canFuncEditar = pode(perms, "funcionario.editar");
  const canFuncExcluir = pode(perms, "funcionario.excluir");
  const canFichaExcluir = pode(perms, "ficha.excluir");
  const [view, setView] = useState<any>(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      const v = sp.get("v");
      if (v) return v;
    }
    return "painel";
  });
  const [empresas, setEmpresas] = useState<any[] | null>(null);
  /*
   * Grupos de empresas — "The Best" e "Passos" são do mesmo dono.
   *
   * Vivem só no banco, sem cópia no localStorage: são poucos, mudam raramente e
   * não fazem falta offline. Falha ao carregar deixa a lista vazia e o seletor
   * some; o resto da tela segue funcionando.
   */
  const [grupos, setGrupos] = useState<Grupo[]>([]);
  const [fichas, setFichas] = useState<any[] | null>(null);
  const [draft, setDraft] = useState<any>(null);
  const [fotos, setFotos] = useState<any[]>([]);
  // leitura avulsa: lê o cartão sem criar ficha nem gravar nada
  const [avulsa, setAvulsa] = useState<any>(null);
  const [lendo, setLendo] = useState(false);
  const [erroIA, setErroIA] = useState("");
  const [editEmp, setEditEmp] = useState<any>(null);
  const [verFotos, setVerFotos] = useState(false);
  const [fechadaAgora, setFechadaAgora] = useState(false);
  const [themeMode, , toggleTheme] = useTheme();
  const tema: "claro" | "escuro" = themeMode === "dark" ? "escuro" : "claro";
  const [gaveta, setGaveta] = useState<string | null>(null);
  const [funcForm, setFuncForm] = useState<any>(null);
  const [salvarNoCadastro, setSalvarNoCadastro] = useState(true);
  const [confirmar, setConfirmar] = useState<any>(null);
  const pedirConfirmacao = (msg: string, acao: () => void) => setConfirmar({ msg, acao });
  const [gavFicha, setGavFicha] = useState<string | null>(null);
  const [sideAberta, setSideAberta] = useState(true);
  const [emBreveAberto, setEmBreveAberto] = useState(false);
  const [buscaFicha, setBuscaFicha] = useState("");
  const [painelVerTodas, setPainelVerTodas] = useState(false);
  const [menuFicha, setMenuFicha] = useState<string | null>(null);
  // Dia com o menu de ocorrência aberto na grade de conferência.
  const [menuOc, setMenuOc] = useState<number | null>(null);
  useEffect(() => {
    if (menuOc == null) return;
    const fechar = () => setMenuOc(null);
    const porTecla = (ev: KeyboardEvent) => { if (ev.key === "Escape") setMenuOc(null); };
    document.addEventListener("click", fechar);
    document.addEventListener("keydown", porTecla);
    return () => {
      document.removeEventListener("click", fechar);
      document.removeEventListener("keydown", porTecla);
    };
  }, [menuOc]);
  const [fichasEmpAberto, setFichasEmpAberto] = useState<string | null>(null);
  const [avisoRecibo, setAvisoRecibo] = useState("");
  const [lote, setLote] = useState<any>({ empresaId: "", referente: "", usarDSR: false, diasUteis: 25, diasDescanso: 5, salarios: {}, salvar: true });
  const [avisoBackup, setAvisoBackup] = useState("");
  const [cfgTab, setCfgTab] = useState<"geral" | "backup" | "usuarios" | "folha" | "filtros">("usuarios");
  const [rubricas, setRubricas] = useState<Rubrica[]>(() => rubricasPadrao());
  const [novaRub, setNovaRub] = useState<{ nome: string; efeito: "abona" | "desconta" }>({ nome: "", efeito: "abona" });
  const [erroRub, setErroRub] = useState("");
  const [erroRubBanco, setErroRubBanco] = useState("");
  const rubTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Cache primeiro para a tela pintar, banco em seguida — mesmo padrão de
  // empresas e fichas. O banco é a fonte da verdade.
  useEffect(() => {
    const l = carregarRubricas();
    aplicarRubricas(l);
    setRubricas(l);
    (async () => {
      try {
        const doBanco = await carregarRubricasDoBanco();
        setRubricas(doBanco);
      } catch (e: any) {
        setErroRubBanco(`Não consegui ler as rubricas do banco: ${e?.message || e}. Usando a cópia local deste navegador.`);
      }
    })();
  }, []);

  /*
   * A tela chama isto a cada tecla digitada no nome da rubrica. No localStorage
   * isso era inofensivo; no banco seria uma requisição por tecla. O estado e o
   * cache mudam na hora — o que mantém a digitação fluida e a apuração correta
   * mesmo antes de gravar — e a ida ao banco espera parar de digitar.
   */
  const gravarRubricas = (l: Rubrica[]) => {
    setRubricas(l);
    salvarRubricas(l);
    if (rubTimer.current) clearTimeout(rubTimer.current);
    rubTimer.current = setTimeout(() => {
      salvarRubricasNoBanco(l)
        .then(() => setErroRubBanco(""))
        .catch((e: any) => setErroRubBanco(`Não consegui gravar as rubricas no banco: ${e?.message || e}. A alteração vale só neste navegador.`));
    }, 800);
  };
  useEffect(() => () => { if (rubTimer.current) clearTimeout(rubTimer.current); }, []);

  const [rapido, setRapido] = useState<any>(null);
  const [msgRapido, setMsgRapido] = useState("");
  const [ocorLote, setOcorLote] = useState<any>(null);
  useEffect(() => { setRapido(null); setMsgRapido(""); setOcorLote(null); }, [draft?.id]);
  const [extr, setExtr] = useState<any>({ empresaId: "", funcionarioId: "" });
  const [compFech, setCompFech] = useState(() => { const h = new Date(); const m = h.getMonth() === 0 ? 12 : h.getMonth(); const a = h.getMonth() === 0 ? h.getFullYear() - 1 : h.getFullYear(); return { mes: m, ano: a }; });
  const [fechExp, setFechExp] = useState<Record<string, boolean>>({});
  const [etapaAberta, setEtapaAberta] = useState<"id" | "jor" | "foto" | null>(null);
  /*
   * Estado do recibo em branco.
   *
   * Existe como função, e não como objeto solto, porque preencher o recibo a
   * partir de uma ficha precisa PARTIR DAQUI. Antes a tela fazia
   * `setRecibo({ ...recibo, ... })`: dos 25 campos, 16 eram sobrescritos e 9
   * sobreviviam do recibo anterior — entre eles `comissao`, `descDias` e
   * `descHoras`. A comissão de um funcionário entrava no recibo do próximo.
   */
  const reciboVazio = () => ({
    empresaId: "", funcNome: "", funcId: "", salario: "", comissao: "", referente: "",
    usarDSR: false, diasUteis: 25, diasDescanso: 5,
    descManual: false, descDias: "", descHoras: "",
    jornadaMes: 220,
    modoDiaria: false, qtdDiarias: "", valorDiaria: "",
    usarDsrDiaria: false, dsrDiariaValor: "", usarDsrComissao: false,
    modoFolha: false, ex50Min: 0, ex100Min: 0, diasUteisMes: 22, diasDescMes: 4,
    modoLivre: false,
  });
  const [recibo, setRecibo] = useState<any>(reciboVazio());

  /*
   * Trocar de empresa ou de funcionário zera os campos que pertencem à PESSOA:
   * salário, comissão, descontos, diárias e os minutos de extra vindos da ficha.
   *
   * O que sobrevive é o que pertence ao OPERADOR ou à COMPETÊNCIA — jornada
   * mensal, dias úteis/descanso do mês, o texto do "referente a" e o tipo de
   * recibo escolhido. Emitir vários recibos do mesmo mês em sequência continua
   * rápido, sem carregar dinheiro de um para o outro.
   */
  const trocarPessoaDoRecibo = (patch: Record<string, unknown>) =>
    setRecibo((r: any) => ({
      ...reciboVazio(),
      jornadaMes: r.jornadaMes,
      diasUteis: r.diasUteis, diasDescanso: r.diasDescanso,
      diasUteisMes: r.diasUteisMes, diasDescMes: r.diasDescMes,
      referente: r.referente,
      modoDiaria: r.modoDiaria, modoLivre: r.modoLivre, modoFolha: r.modoFolha,
      empresaId: r.empresaId,
      ...patch,
    }));
  const [reciboAba, setReciboAba] = useState<"ind" | "lote">("ind");
  const [calc, setCalc] = useState({ aberta: false, tela: "0", acc: null as any, op: null as any, novo: true });
  const [dsrCalc, setDsrCalc] = useState<any>({ salario: "", diasUteis: 25, diasDescanso: 5 });
  const [cfgAberto, setCfgAberto] = useState(false);
  const [cfgKey, setCfgKey] = useState("");

  const empFormVazio = () => ({ nome: "", cidade: "", uf: "MT", jSem: 8, jSex: 8, jSab: 4, tol: 10, corpus: true, carnaval: false, feriadosExtras: [] as any[], setores: [] as string[], ocorrencias: [] as OcorrenciaEmpresa[], grupoId: null as string | null });
  const [empForm, setEmpForm] = useState<any>(empFormVazio());
  const [efDia, setEfDia] = useState(""); const [efMes, setEfMes] = useState(""); const [efNome, setEfNome] = useState("");
  const [novoSetor, setNovoSetor] = useState("");
  const [criandoGrupo, setCriandoGrupo] = useState(false);
  const [nomeGrupoNovo, setNomeGrupoNovo] = useState("");
  const [erroGrupo, setErroGrupo] = useState("");
  const [novaOc, setNovaOc] = useState<OcorrenciaEmpresa>({ nome: "", efeito: "abona" });
  const [erroOc, setErroOc] = useState("");
  const [buscaEmp, setBuscaEmp] = useState("");
  /*
   * Agrupar começa DESLIGADO, e isso é decisão, não descuido.
   *
   * Agrupar reordena: as empresas do mesmo dono saem do lugar alfabético e
   * sobem para o topo. Quem conhece a lista pela posição vê as suas empresas
   * "sumirem" — foi exatamente o que aconteceu no escritório, e o relato veio
   * como perda de dado. Nada se perdeu: a lista tinha mudado de ordem sem
   * avisar.
   *
   * Ligado por quem quer, guardado entre sessões. E a etiqueta de grupo fica
   * no cartão nos dois modos, para a informação não morar só na ordem.
   */
  const [agrupar, setAgrupar] = useState<boolean>(() => stGet("cp_agrupar", false));
  /*
   * Guarda quais grupos estão FECHADOS, e não quais estão abertos.
   *
   * Assim grupo novo nasce aberto: quem acabou de criar quer ver o que entrou
   * nele. Guardando os abertos, todo grupo novo apareceria fechado e vazio, e
   * pareceria que a criação não funcionou.
   */
  const [gruposFechados, setGruposFechados] = useState<string[]>(() => stGet("cp_grupos_fechados", []));
  const [novaEmpAberta, setNovaEmpAberta] = useState(false);
  const [excluirEmp, setExcluirEmp] = useState<any>(null);
  const [excluirEmpTxt, setExcluirEmpTxt] = useState("");
  useEffect(() => { setEmpForm(editEmp ? { ...editEmp, feriadosExtras: editEmp.feriadosExtras || [], setores: editEmp.setores || [], ocorrencias: editEmp.ocorrencias || [] } : empFormVazio()); setEfDia(""); setEfMes(""); setEfNome(""); setNovoSetor(""); setNovaOc({ nome: "", efeito: "abona" }); setErroOc(""); setCriandoGrupo(false); setNomeGrupoNovo(""); setErroGrupo(""); }, [editEmp]);

  const prevEmpRef = useRef<any[]>([]);
  const prevFxRef = useRef<any[]>([]);
  const bootedRef = useRef(false);
  /** Cadastro salvo antes de a carga terminar. Aplicado no fim do boot. */
  const empPendenteRef = useRef<any[] | null>(null);
  const [booted, setBooted] = useState(false);

  useEffect(() => {
    const versaoLida = stGet("cp_versao", 1);
    let emps = stGet<any[]>("cp_empresas", []).map(migrarEmpresa);
    let fxs = stGet<any[]>("cp_fichas", []).map(migrarFicha);
    const jaSemeado = stGet("cp_seed_lucky", false);
    if (!jaSemeado) {
      if (!emps.some((e) => (e.nome || "").trim().toLowerCase() === "lucky star")) {
        emps = [...emps, SEED_LUCKY_EMPRESA].sort((a: any, b: any) => a.nome.localeCompare(b.nome));
      }
      stSet("cp_seed_lucky", true);
    }
    if ((versaoLida as number) !== SCHEMA_VERSAO || !jaSemeado) {
      stSet("cp_empresas", emps); stSet("cp_fichas", fxs); stSet("cp_versao", SCHEMA_VERSAO);
    }
    // Mostra local imediatamente
    setEmpresas(emps);
    setFichas(fxs);
    // tema é gerenciado pelo hook useTheme (raiz do app)
    setSideAberta(stGet("cp_side", true));
    setCfgKey(stGet("cp_ak", ""));

    // Tenta carregar do banco; se houver dados, substitui o local
    (async () => {
      try {
        const [dbE, dbF] = await Promise.all([listEmpresas(), listFichas()]);
        /*
         * Uma decisão POR COLEÇÃO, e não uma condição para as duas.
         *
         * Era `if (dbE.length || dbF.length)`. Bastava vir uma ficha para o
         * ramo inteiro entrar — e aí `setEmpresas([])` esvaziava a tela E
         * `stSet("cp_empresas", [])` sobrescrevia a última cópia local das
         * empresas com vazio. Um retorno vazio passageiro virava perda
         * permanente do cache naquele navegador, sem volta.
         *
         * Lista vazia agora significa "não substitui": mantém o que já estava
         * na tela e no cache. Cadastro só desaparece se alguém apagar de
         * propósito, nunca porque uma leitura voltou curta.
         */
        if (dbE.length) {
          const emp2 = dbE.map(migrarEmpresa);
          setEmpresas(emp2);
          stSet("cp_empresas", emp2);
          prevEmpRef.current = emp2;
        } else {
          prevEmpRef.current = emps;
        }
        if (dbF.length) {
          const fx2 = dbF.map(migrarFicha);
          setFichas(fx2);
          stSet("cp_fichas", fx2);
          prevFxRef.current = fx2;
        } else {
          prevFxRef.current = fxs;
        }
      } catch (err) {
        console.warn("[sync] carga inicial falhou, usando cache local", err);
        prevEmpRef.current = emps;
        prevFxRef.current = fxs;
      } finally {
        bootedRef.current = true;
        // Estado além do ref porque o salvamento automático precisa ACORDAR
        // quando o boot termina. A tela fica utilizável muito antes disto — as
        // linhas acima já preencheram tudo do cache local — e um rascunho
        // digitado nessa janela ficava esperando um efeito que nunca reagia.
        setBooted(true);

        /*
         * Cadastro salvo antes daqui: aplicar agora, com a comparação certa.
         *
         * Mas NÃO a lista inteira. `pend` nasceu do cache local; mandá-la como
         * está faria o diff tratar como exclusão tudo o que a carga trouxe e o
         * cache não tinha — apagaria do banco registros que acabaram de chegar.
         *
         * Só o que mudou, por id, enxertado na lista autoritativa. Exclusão
         * feita nessa janela não é reaplicada: some da tela na carga seguinte,
         * o que é bem melhor do que arriscar apagar do banco por engano.
         */
        const pend = empPendenteRef.current;
        empPendenteRef.current = null;
        if (pend) {
          const antes = new Map(emps.map((e: any) => [e.id, JSON.stringify(e)]));
          const mudados = pend.filter((e: any) => antes.get(e.id) !== JSON.stringify(e));
          if (mudados.length) {
            const merged = [...prevEmpRef.current];
            for (const e of mudados) {
              const i = merged.findIndex((x: any) => x.id === e.id);
              if (i >= 0) merged[i] = e; else merged.push(e);
            }
            merged.sort((a: any, b: any) => String(a.nome || "").localeCompare(String(b.nome || "")));
            salvarEmpresas(merged);
          }
        }
      }
    })();

    /*
     * Grupos carregam FORA do caminho crítico, e de propósito.
     *
     * Estavam com `await` dentro do `finally`, antes de `bootedRef = true`. O
     * `try/catch` ali cobria o erro, mas não cobria o caso pior: a resposta
     * nunca chegar. Um GET pendurado — rede ruim, proxy do escritório, policy
     * lenta — deixava o boot preso para sempre, e como `salvarEmpresas`
     * enfileira enquanto `!booted`, o cadastro simplesmente PARAVA DE GRAVAR.
     * Sem aviso: a tela renderizava do cache, o botão "Salvar empresa"
     * respondia, o drawer fechava, e nada saía do navegador. No recarregamento
     * seguinte voltava o estado antigo — que é exatamente "salvei e sumiu".
     *
     * Isto entrou junto com os grupos, a mesma funcionalidade em uso quando o
     * escritório relatou empresas sumindo depois de agrupar.
     *
     * Grupo é conveniência de organização: sem ele o seletor some, o cabeçalho
     * do Painel some, e o resto do sistema trabalha igual. Nada disso justifica
     * ficar entre a pessoa e a gravação do cadastro dela.
     */
    void listGrupos().then(setGrupos).catch((err) => console.warn("[sync] grupos", err));
  }, []);


  const alternarTema = () => { toggleTheme(); };
  const alternarSide = () => { setSideAberta((v: boolean) => { const nv = !v; stSet("cp_side", nv); return nv; }); };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const editing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (e.target as HTMLElement)?.isContentEditable;
      if (editing) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") { e.preventDefault(); alternarSide(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  /**
   * Falha de gravação do cadastro, dita na tela.
   *
   * Antes o erro parava num `console.warn`: uma coluna que ainda não existe no
   * banco faz o PostgREST recusar TODOS os cadastros, e a tela continuava
   * dizendo que estava tudo certo. Quem fosse depurar não tinha uma pista.
   */
  const [erroCadastro, setErroCadastro] = useState("");

  /*
   * `prevEmpRef` é o retrato do que o BANCO tem, não do que a tela tentou.
   *
   * Ele avançava para `arr` antes de a gravação responder. Duas consequências,
   * e a segunda é pior que a primeira:
   *
   * 1. falhou uma vez, aquela alteração nunca mais é tentada — o diff seguinte
   *    compara contra um retrato que mente, e não acha diferença nenhuma;
   *
   * 2. o operador reage ao aviso vermelho clicando "Salvar" outra vez. O
   *    conteúdo é idêntico, o diff dá vazio, `falhas` volta vazio — e o aviso
   *    SUMIA. O sistema informava que tinha salvado sem ter enviado uma única
   *    requisição. A tentativa de correção é o que produzia a mentira.
   *
   * Agora, em caso de falha, o retrato volta para `prev`. A próxima gravação
   * volta a enxergar a diferença e tenta de novo. Reenvia junto o que já tinha
   * dado certo — upsert é idempotente, e é bem mais fácil de raciocinar do que
   * reverter registro a registro.
   */
  const salvarEmpresas = (arr: any[]) => {
    setEmpresas(arr); stSet("cp_empresas", arr);
    /*
     * Antes do boot, isto simplesmente não fazia nada — sem aviso, sem fila.
     *
     * E a janela é larga: `empresas` deixa de ser null com o cache local, muito
     * antes de a rede responder. A tela de Empresas renderiza inteira, com os
     * botões ativos. Salvar aí e deixar a carga chegar apagava a alteração do
     * estado E do cache, porque a resposta do banco substitui os dois.
     *
     * Enfileirar em vez de descartar: o boot aplica o pendente depois de fixar
     * o retrato, e aí a gravação acontece com a comparação certa.
     */
    if (!bootedRef.current) { empPendenteRef.current = arr; return; }
    const prev = prevEmpRef.current;
    prevEmpRef.current = arr;
    void syncEmpresasDelta(prev, arr).then((r) => {
      if (r.falhas.length) {
        prevEmpRef.current = prev;
        setErroCadastro(`Não foi possível salvar ${r.falhas[0].nome}: ${r.falhas[0].erro}`);
        return;
      }
      // Só limpa o aviso quando ALGO chegou ao banco. Sem esta guarda, uma
      // gravação sem diferença nenhuma apagaria o erro de uma anterior.
      if (r.gravadas > 0) setErroCadastro("");
    });
  };
  /**
   * Devolve o resultado da ida ao banco para quem quiser esperar por ele.
   * Chamadas antigas continuam funcionando sem `await` — só não sabem o
   * desfecho, que é exatamente o que o salvamento do rascunho precisa saber.
   */
  const salvarFichas = (arr: any[]) => {
    setFichas(arr); stSet("cp_fichas", arr);
    if (!bootedRef.current) return Promise.resolve(null);
    const prev = prevFxRef.current;
    prevFxRef.current = arr;
    return syncFichasDelta(prev, arr).then((r) => {
      /*
       * Mesma razão do `salvarEmpresas`: o retrato é do BANCO, não do que a
       * tela tentou. Aqui o estrago tinha nome e botão.
       *
       * Digitar de novo salvava, porque a tecla seguinte gera um diff novo que
       * supera a gravação que falhou. Mas quem parava de digitar e clicava em
       * "Tentar de novo" — o botão que a própria tela oferece diante do erro —
       * caía em diff vazio, `gravadas === 0`, e o estado virava "pendente".
       * O botão não mentia, mas nunca conseguia dar certo: era decoração.
       */
      if (r.falhas.length) prevFxRef.current = prev;
      return r;
    });
  };
  const empresaDo = (f: any) => empresas?.find((e) => e.id === f?.empresaId);

  /* ---------- salvamento automático do rascunho ----------
   *
   * Antes daqui, `salvarFichas` só era chamado ao FECHAR o ponto, ao excluir uma
   * ficha e ao importar backup. Enquanto se digitava a grade, tudo vivia em
   * estado do React: fechar a aba, recarregar ou trocar de tela perdia o mês
   * inteiro de trabalho. Era também a razão de "voltar" perder dados — não é a
   * navegação que apaga, é que nunca houve gravação.
   *
   * Agora qualquer alteração do rascunho vai ao banco 2s depois de parar de
   * digitar, e o estado disso fica visível na tela. O usuário nunca precisa
   * adivinhar se o trabalho está guardado.
   */
  type EstadoRascunho = "ocioso" | "pendente" | "salvando" | "salvo" | "erro" | "so-local";
  const [rascunho, setRascunho] = useState<{ estado: EstadoRascunho; msg: string; em: number | null }>(
    { estado: "ocioso", msg: "", em: null },
  );
  const rascunhoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /*
   * O "já foi salvo assim" é POR FICHA.
   *
   * Com um valor só para todas, sair de uma ficha e abrir outra fazia a segunda
   * parecer editada — e 2s depois ela era gravada sem ninguém ter tocado nela.
   * Sozinho isso só sujava o `updated_at`; com duas pessoas no sistema, subia
   * uma cópia velha por cima do que o colega tinha acabado de salvar.
   */
  const rascunhoSalvoRef = useRef<Map<string, string>>(new Map());
  const fichasRef = useRef<any[] | null>(null);
  const draftRef = useRef<any>(null);
  // Cada gravação leva um número. Só a última pode pintar a tela: com a rede
  // lenta duas ficam em voo, e a que responde por último não é a mais nova.
  const geracaoRef = useRef(0);

  useEffect(() => { fichasRef.current = fichas; }, [fichas]);
  useEffect(() => { draftRef.current = draft; }, [draft]);

  const gravarRascunho = async (fx: any, serial: string) => {
    const geracao = ++geracaoRef.current;
    const atual = () => geracao === geracaoRef.current;
    setRascunho({ estado: "salvando", msg: "", em: null });
    const arr = (fichasRef.current || []).filter((f: any) => f.id !== fx.id);
    arr.unshift(fx);
    try {
      const r = await salvarFichas(arr);
      if (!atual()) return;
      /*
       * `salvarFichas` devolve `null` enquanto a carga inicial do banco não
       * terminou — e a tela fica utilizável bem antes disso, porque o cache
       * local já preencheu tudo. Tratar `null` como sucesso pintava "Salvo às
       * 14:32" sem uma única requisição: exatamente a mentira que este
       * salvamento automático existe para acabar.
       */
      if (!r || r.gravadas === 0) {
        if (r && r.falhas.length) setRascunho({ estado: "erro", msg: r.falhas[0].erro, em: null });
        else if (r && r.semEmpresa.length) setRascunho({ estado: "so-local", msg: "a empresa desta ficha ainda não foi sincronizada", em: null });
        else setRascunho({ estado: "pendente", msg: "", em: null });
        return;
      }
      rascunhoSalvoRef.current.set(fx.id, serial);
      if (r.falhas.length) setRascunho({ estado: "erro", msg: r.falhas[0].erro, em: null });
      else setRascunho({ estado: "salvo", msg: "", em: Date.now() });
    } catch (e: any) {
      if (atual()) setRascunho({ estado: "erro", msg: e?.message || String(e), em: null });
    }
  };

  useEffect(() => {
    if (rascunhoTimer.current) { clearTimeout(rascunhoTimer.current); rascunhoTimer.current = null; }
    if (!draft) { setRascunho({ estado: "ocioso", msg: "", em: null }); return; }

    // Ficha fechada não é rascunho: quem grava é o fecharPonto, com os totais.
    if (draft.status === "fechada") { setRascunho({ estado: "ocioso", msg: "", em: null }); return; }

    const serial = JSON.stringify(draft);
    // Abrir uma ficha existente não é edição — sem isto, todo clique em "Abrir
    // ficha" dispararia uma gravação de dados idênticos.
    if (rascunhoSalvoRef.current.get(draft.id) === serial) return;
    /*
     * "Esta ficha já está no banco assim" — e a pergunta é sobre o BANCO.
     *
     * A comparação era com `fichas`, o estado da tela. Mas `salvarFichas`
     * escreve nesse estado ANTES de saber se o banco aceitou: depois de uma
     * gravação que falhou, `fichas` já continha uma ficha idêntica ao rascunho,
     * e este atalho concluía "já está salva" e marcava como salva o que nunca
     * saiu do navegador.
     *
     * O efeito prático era o botão "Tentar de novo" não fazer nada: ele
     * verifica esta mesma marca antes de gravar, encontrava a marca falsa e
     * desistia em silêncio. Era decoração diante de um erro real.
     *
     * `prevFxRef` é o retrato do que o banco tem. É a pergunta certa.
     */
    if (!rascunhoSalvoRef.current.has(draft.id) && (prevFxRef.current || []).some((f: any) => f.id === draft.id && JSON.stringify(f) === serial)) {
      rascunhoSalvoRef.current.set(draft.id, serial);
      return;
    }

    // `fichas.empresa_id` é NOT NULL no banco: ficha sem empresa não tem como
    // ser gravada. Melhor dizer isso do que fingir que salvou.
    if (!draft.empresaId) { setRascunho({ estado: "so-local", msg: "escolha a empresa para o rascunho ser guardado", em: null }); return; }

    setRascunho((r) => ({ ...r, estado: "pendente" }));
    // Antes de a carga do banco responder não há como gravar. O efeito reage de
    // novo quando `booted` vira true, e aí o que foi digitado nessa janela vai.
    if (!booted) return;
    rascunhoTimer.current = setTimeout(() => { void gravarRascunho(draft, serial); }, 2000);
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [draft, booted]);

  useEffect(() => () => {
    if (rascunhoTimer.current) clearTimeout(rascunhoTimer.current);
    /*
     * Desmontar jogava fora os últimos 2 segundos. A barra lateral tem `Link`
     * do router: trocar de rota desmonta esta tela, e quem acabou de digitar
     * perdia justamente o que acabou de digitar.
     */
    const fx = draftRef.current;
    if (!fx || fx.status === "fechada" || !fx.empresaId || !bootedRef.current) return;
    const serial = JSON.stringify(fx);
    if (rascunhoSalvoRef.current.get(fx.id) !== serial) void gravarRascunho(fx, serial);
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, []);

  /**
   * O estado da gravação, dito em português na tela. Sem isto o salvamento
   * automático seria invisível — e invisível é indistinguível de inexistente,
   * que é justamente a queixa que originou esta mudança.
   */
  const EstadoRascunhoTag = () => {
    if (rascunho.estado === "ocioso") return null;
    const quando = rascunho.em ? new Date(rascunho.em).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "";
    const texto =
      rascunho.estado === "pendente" ? "Alterações não salvas"
      : rascunho.estado === "salvando" ? "Salvando…"
      : rascunho.estado === "salvo" ? `Salvo às ${quando}`
      : rascunho.estado === "so-local" ? `Só neste navegador — ${rascunho.msg}`
      : `Falha ao salvar — ${rascunho.msg}`;
    const cls = rascunho.estado === "salvo" ? "green" : rascunho.estado === "erro" ? "red" : "";
    return (
      <span className={`stamp ${cls}`} data-testid="estado-rascunho" data-estado={rascunho.estado} title={texto}>
        {rascunho.estado === "salvando" && <Loader2 size={11} style={{ animation: "spin 1s linear infinite" }} />}
        {texto}
        {rascunho.estado === "erro" && (
          <button className="btn ghost sm" style={{ marginLeft: 6, padding: "2px 8px" }} onClick={gravarRascunhoAgora}>Tentar de novo</button>
        )}
      </span>
    );
  };

  /** Grava agora, sem esperar o tempo. Usado ao sair da ficha. */
  const gravarRascunhoAgora = () => {
    if (rascunhoTimer.current) { clearTimeout(rascunhoTimer.current); rascunhoTimer.current = null; }
    if (!draft || draft.status === "fechada" || !draft.empresaId) return;
    const serial = JSON.stringify(draft);
    if (rascunhoSalvoRef.current.get(draft.id) === serial) return;
    void gravarRascunho(draft, serial);
  };

  const salvarFuncionario = (empresaId: string, func: any, removerId?: string) => {
    if (!empresas) return;
    const atual = func
      ? empresas.find((e) => e.id === empresaId)?.funcionarios?.find((x: any) => x.id === func.id)
      : null;
    const funcionario = func ? { ...(atual || {}), ...func } : func;
    if (funcionario && Object.prototype.hasOwnProperty.call(func, "salario")) {
      const salNovo = parseSalario(func.salario);
      const salAtual = parseSalario(atual?.salario);
      if (salNovo !== null) funcionario.salario = salNovo;
      else if (salAtual !== null) funcionario.salario = salAtual;
      else delete funcionario.salario;
    }
    const arr = empresas.map((e) => {
      if (e.id !== empresaId) return e;
      let fs = [...(e.funcionarios || [])];
      if (removerId) fs = fs.filter((x: any) => x.id !== removerId);
      else { fs = fs.filter((x: any) => x.id !== funcionario.id); fs.push(funcionario); fs.sort((a: any, b: any) => a.nome.localeCompare(b.nome)); }
      return { ...e, funcionarios: fs };
    });
    salvarEmpresas(arr);
  };

  const totaisDe = (fx: any) => {
    if (fx.totais && typeof fx.totais.ex50 === "number") return fx.totais;
    const emp = empresaDo(fx); const fer = holidaysFor(fx.mes, fx.ano, emp);
    let tw = 0, tp = 0, ex = 0, fa = 0, nt = 0, ex50 = 0, ex100 = 0, diasTrab = 0;
    for (let d = 1; d <= diasNoMes(fx.mes, fx.ano); d++) {
      const wd = new Date(fx.ano, fx.mes - 1, d).getDay();
      const feriado = !!fer[d];
      const c = calcDia(fx.dias?.[d] || {}, wd, feriado, fx.jornada, fx.jornada.tol, !!fx.diarias, emp?.ocorrencias);
      tw += c.worked; tp += c.prev; nt += c.noturno;
      if (c.worked > 0) diasTrab++;
      if (c.saldo > 0) { ex += c.saldo; if (wd === 0 || feriado) ex100 += c.saldo; else ex50 += c.saldo; }
      if (c.saldo < 0) fa += -c.saldo;
    }
    return { tw, tp, liq: tw - tp, ex, fa, nt, ex50, ex100, diasTrab };
  };

  // Recibo direto da folha — TUDO calculado por minuto trabalhado (não por dia decimal):
  // base = Σ minutos trabalhados × valorMinuto (valorMinuto = salário / (220h × 60min)).
  // Extras 50% em dia útil/sábado, 100% em domingo/feriado; DSR sobre extras.
  const calcularReciboFolha = (fx: any) => {
    const emp = empresaDo(fx); const fer = holidaysFor(fx.mes, fx.ano, emp);
    const fu = (emp?.funcionarios || []).find((x: any) => x.id === fx.funcionarioId);
    const salario = +(fu?.salario ?? 0) || 0;
    const jor = fx.jornada;
    const nDias = diasNoMes(fx.mes, fx.ano);
    let diasTrab = 0, totalMin = 0, ex50 = 0, ex100 = 0, diasUteis = 0, diasDescanso = 0;
    for (let d = 1; d <= nDias; d++) {
      const wd = new Date(fx.ano, fx.mes - 1, d).getDay();
      const feriado = !!fer[d];
      const c = calcDia(fx.dias?.[d] || {}, wd, feriado, jor, jor.tol, !!fx.diarias, emp?.ocorrencias);
      const isDescanso = wd === 0 || feriado;
      if (isDescanso) diasDescanso++; else diasUteis++;
      if (c.worked > 0) {
        diasTrab++;
        totalMin += c.worked;
        if (isDescanso) ex100 += c.worked;
        else if (c.worked > c.prev) ex50 += (c.worked - c.prev);
      }
    }
    // Valor do minuto — base de extras/DSR (nunca converte hora extra para decimal).
    const valorMinuto = valorMinutoPorSalario(salario);
    // Base do pagamento = minutos efetivamente trabalhados × valor-minuto.
    const totalTrabalhado = totalMin * valorMinuto;
    // "Diária média" só existe para exibição: base ÷ dias trabalhados (não é o cálculo).
    const vDiaria = diasTrab > 0 ? totalTrabalhado / diasTrab : 0;
    const vEx50 = ex50 * valorMinuto * 1.5;
    const vEx100 = ex100 * valorMinuto * 2;
    const vExtras = vEx50 + vEx100;
    const vDsr = diasUteis > 0 ? (vExtras / diasUteis) * diasDescanso : 0;
    const total = totalTrabalhado + vExtras + vDsr;
    return { salario, fu, diasTrab, totalMin, totalTrabalhado, ex50, ex100, vDiaria, valorMinuto, vEx50, vEx100, vDsr, total, diasUteis, diasDescanso };
  };

  const gerarReciboDaFolha = (fx: any) => {
    const emp = empresaDo(fx);
    const r = calcularReciboFolha(fx);
    if (!r.fu) { setAvisoRecibo("Selecione o funcionário na ficha antes de gerar o recibo."); return; }
    if (r.salario <= 0) { setAvisoRecibo("Cadastre o salário do funcionário no gaveteiro da empresa antes de gerar o recibo."); return; }
    const linhas: string[] = [];
    linhas.push(`${r.totalMin} min × ${brlPrec(r.valorMinuto, 5)} (minuto normal) = ${brl(r.totalTrabalhado)}`);
    if (r.vEx50 > 0) linhas.push(`${r.ex50} min × ${brlPrec(r.valorMinuto * 1.5, 5)} (minuto extra 50%) = ${brl(r.vEx50)}`);
    if (r.vEx100 > 0) linhas.push(`${r.ex100} min × ${brlPrec(r.valorMinuto * 2, 5)} (minuto extra 100%) = ${brl(r.vEx100)}`);
    if (r.vDsr > 0) linhas.push(`DSR sobre extras = ${brl(r.vDsr)}`);
    const composicao = linhas.length ? ` (sendo ${linhas.join("; ")})` : "";
    const ref = `serviços prestados em ${MESES[fx.mes - 1]}/${fx.ano}`;
    const hoje = new Date().toLocaleDateString("pt-BR");
    if (abrirJanelaRecibos(`Recibo ${r.fu.nome}`, reciboSecaoHTML({
      empN: emp?.nome || "", cidade: emp?.cidade || "", nome: r.fu.nome,
      total: r.total, composicao, ref, hoje,
    }))) setAvisoRecibo("");
  };

  // Prefill a tela de Recibos com dados da ficha (diária + salário/folha)
  const abrirReciboDaFicha = (fx: any, tot?: { ex50: number; ex100: number; diasTrab: number; tw?: number }) => {
    const emp = empresaDo(fx);
    const fu = (emp?.funcionarios || []).find((x: any) => x.id === fx.funcionarioId);
    const t = tot || (() => { const T = totaisDe(fx); return { ex50: T.ex50 || 0, ex100: T.ex100 || 0, diasTrab: T.diasTrab || 0, tw: T.tw || 0 }; })();
    const fer = holidaysFor(fx.mes, fx.ano, emp);
    const nDias = diasNoMes(fx.mes, fx.ano);
    let diasUteisMes = 0, diasDescMes = 0;
    for (let d = 1; d <= nDias; d++) {
      const wd = new Date(fx.ano, fx.mes - 1, d).getDay();
      if (wd === 0 || !!fer[d]) diasDescMes++; else diasUteisMes++;
    }
    const salNum = fu?.salario != null && fu?.salario !== "" ? +fu.salario || 0 : 0;
    const valorDiariaFicha = fx.diarias ? valorDiariaPorSalario(salNum) : "";
    setRecibo({
      // Parte do recibo em branco, não do anterior. Comissão, descontos e as
      // opções de DSR de outro funcionário não podem atravessar para cá.
      ...reciboVazio(),
      // Única exceção deliberada: a jornada mensal é preferência do escritório,
      // não dado do funcionário, então acompanha o operador entre recibos.
      jornadaMes: recibo.jornadaMes || 220,
      empresaId: emp?.id || "",
      funcNome: fu?.nome || fx.funcionario || "",
      funcId: fu?.id || fx.funcionarioId || "",
      salario: salNum > 0 ? String(salNum) : "",
      modoDiaria: !!fx.diarias,
      qtdDiarias: String(t.diasTrab || 0),
      valorDiaria: valorDiariaFicha || "",
      referente: `${fx.diarias ? "serviços prestados" : "salário"} de ${MESES[fx.mes - 1]}/${fx.ano}`,
      // Em diária vinda da ficha: também calcular extras e DSR sobre extras via "modoFolha"
      modoFolha: true,
      ex50Min: t.ex50 || 0,
      ex100Min: t.ex100 || 0,
      diasUteisMes,
      diasDescMes,
    });
    setAvisoRecibo("");
    setView("recibos");
  };



  const reciboSecaoHTML = ({ empN, cidade, nome, total, composicao, ref, hoje, cnpj }: any) => {
    const via = (etiqueta: string) => `
  <div class="via">
    <div class="via-tag">${esc(etiqueta)}</div>
    <h1>RECIBO DE PAGAMENTO</h1><hr class="rule">
    <p class="valor">Valor: ${esc(brl(total))}</p>
    <p class="corpo">Eu, <strong>${esc(nome)}</strong>, declaro ter recebido de <strong>${esc(empN)}</strong>${cnpj ? ` (${esc(cnpj)})` : ""} a importância de <strong>${esc(brl(total))}</strong>${esc(composicao)}, referente a ${esc(ref)}, dando plena, geral e irrevogável quitação pelo valor discriminado.</p>
    <p class="data">${cidade ? esc(cidade) + ", " : ""}${esc(hoje)}.</p>
    <div class="assinaturas">
      <div class="assin"><div class="linha"></div>${esc(nome)}<div class="sub">Empregado(a)</div></div>
    </div>
  </div>`;
    return `
<div class="doc pg">
  ${via("1ª VIA — EMPREGADOR")}
  <div class="corte"><span>✂ recorte aqui</span></div>
  ${via("2ª VIA — EMPREGADO")}
</div>`;
  };

  const abrirJanelaRecibos = (titulo: string, secoes: string) => {
    // `secoes` já vem escapado de reciboSecaoHTML; aqui falta só o título.
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(titulo)}</title>
<style>
  @page{size:A4;margin:16mm}
  *{font-family:Arial,Helvetica,sans-serif;color:#111;box-sizing:border-box}
  body{margin:0}
  .doc{max-width:178mm;margin:0 auto}
  .pg{page-break-after:always}
  .pg:last-of-type{page-break-after:auto}
  .via{padding:4mm 0}
  .via-tag{font-family:Arial,sans-serif;font-size:9px;letter-spacing:1.5px;color:#666;text-align:right;margin-bottom:6px}
  h1{font-size:19px;letter-spacing:2px;text-align:center;margin:0 0 4px;font-family:Arial,sans-serif}
  .rule{border:none;border-top:1.5px solid #111;margin:8px 0 22px}
  .valor{font-size:16px;font-weight:bold;margin:0 0 18px}
  .corpo{font-size:13.5px;line-height:1.9;text-align:justify;margin:0 0 34px}
  .data{font-size:13.5px;margin:0 0 42px}
  .assinaturas{display:flex;gap:16mm;justify-content:flex-start}
  .assin{width:80mm;font-size:12.5px;text-align:center}
  .assin .linha{border-top:1px solid #111;margin-bottom:6px}
  .assin .sub{font-size:10px;color:#555;margin-top:2px}
  .corte{border-top:1px dashed #999;text-align:center;margin:6mm 0;position:relative}
  .corte span{font-family:Arial,sans-serif;font-size:9px;color:#999;background:#fff;padding:0 8px;position:relative;top:-7px}
  .noprint{margin:22px auto;display:block;padding:10px 18px;font-family:Arial,sans-serif;cursor:pointer}
  @media print{.noprint{display:none}.corte{page-break-inside:avoid}}
</style></head><body>${secoes}
<button class="noprint" onclick="window.print()">Imprimir / Salvar em PDF</button>
<script>window.onload=function(){setTimeout(function(){window.print()},350)}<\/script></body></html>`;
    const w = window.open("", "_blank");
    if (w) { w.document.write(html); w.document.close(); return true; }
    try {
      const blob = new Blob([html], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${(titulo || "recibo").replace(/[^\w\s-]/g, "").replace(/\s+/g, "_")}.html`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setAvisoRecibo("O navegador bloqueou a janela, então baixei o recibo como arquivo. Abra o arquivo baixado (dois cliques) — ele já abre a janela de impressão pra salvar em PDF.");
      return true;
    } catch {
      setAvisoRecibo("Não consegui abrir nem baixar o recibo. Verifique as permissões do navegador e tente de novo.");
      return false;
    }
  };

  /* ---- Ainda dentro do App: guardas de carregamento ---- */
  const cssTag = <style>{PONTO_CSS + "@keyframes spin{to{transform:rotate(360deg)}}"}</style>;
  if (empresas === null || fichas === null) {
    return (<div className="cp-app">{cssTag}
      <div className="cp-wrap"><div className="empty"><Loader2 size={22} style={{ animation: "spin 1s linear infinite" }} /><p>Carregando dados salvos…</p></div></div></div>);
  }

  /* ---------- ações da ficha ---------- */
  const setDia = (d: number, patch: any) => setDraft((f: any) => ({ ...f, dias: { ...f.dias, [d]: { ...(f.dias[d] || { m: ["", ""], t: ["", ""], e: ["", ""], oc: "", inc: [], ok: false }), ...patch } } }));
  const setPar = (d: number, k: string, i: number, v: string) => setDraft((f: any) => {
    const dia = f.dias[d] || { m: ["", ""], t: ["", ""], e: ["", ""], oc: "", inc: [], ok: false };
    const par = [...(dia[k] || ["", ""])]; par[i] = v;
    return { ...f, dias: { ...f.dias, [d]: { ...dia, [k]: par } } };
  });

  async function executarLeitura() {
    setErroIA(""); setLendo(true);
    try {
      const resp: any = await lerCartaoIA(fotos, draft.mes, draft.ano);
      const { dados: out, cortada, reparada, leiturasOk, leiturasTotal } = resp;
      const dias: any = {};
      Object.entries(out.dias || {}).forEach(([d, v]: any) => {
        if (+d < 1 || +d > diasNoMes(draft.mes, draft.ano)) return;
        dias[d] = {
          m: [(v.m?.[0]) || "", (v.m?.[1]) || ""],
          t: [(v.t?.[0]) || "", (v.t?.[1]) || ""],
          e: [(v.e?.[0]) || "", (v.e?.[1]) || ""],
          oc: "", inc: v.inc || [], ok: false
        };
      });
      const obs = [...(out.obs || [])];
      if (typeof leiturasOk === "number" && typeof leiturasTotal === "number") {
        obs.unshift(`Leitura conciliada por maioria: ${leiturasOk}/${leiturasTotal} passagens da IA concordaram.`);
      }
      if (cortada || reparada) {
        const lidos = Object.keys(dias).map(Number);
        const maxDia = lidos.length ? Math.max(...lidos) : 0;
        if (maxDia) dias[maxDia].inc = [...(dias[maxDia].inc || []), "leitura cortada aqui — confira"];
        obs.unshift(`A resposta da leitura foi ${cortada ? "cortada pelo limite de tamanho" : "recuperada de um corte"}${maxDia ? ` — aproveitei os dias completos até o dia ${maxDia}` : ""}. Confira o fim do mês contra a foto.`);
      }
      if (out.mes && out.mes !== draft.mes) obs.unshift(`A IA leu mês ${out.mes} no cartão, diferente do selecionado (${draft.mes}). Confira.`);
      if (out.ano && out.ano !== draft.ano) obs.unshift(`A IA leu ano ${out.ano} no cartão, diferente do selecionado (${draft.ano}). Confira.`);
      setDraft((f: any) => ({ ...f, dias, obs, funcionario: f.funcionario || out.funcionario || "" }));
    } catch (e: any) { setErroIA(e.message || String(e)); }
    setLendo(false);
  }

  function fecharPonto(totais: any) {
    const fx = { ...draft, status: "fechada", fechadaEm: new Date().toISOString(), totais };
    const arr = fichas!.filter((f) => f.id !== fx.id); arr.unshift(fx);
    salvarFichas(arr); setDraft(fx); setFechadaAgora(true);
  }

  function montarAba(f: any) {
    const emp = empresaDo(f) || {} as any;
    const fer = holidaysFor(f.mes, f.ano, emp);
    const nDias = diasNoMes(f.mes, f.ano);
    const jor = f.jornada || {};
    const ws: any = {};
    const merges: any[] = [];
    const put = (r: number, c: number, cell: any) => { ws[XLSX.utils.encode_cell({ r: r - 1, c: c - 1 })] = cell; };
    const txt = (v: any) => ({ t: "s", v });
    const num = (v: any, z?: any) => ({ t: "n", v, z });
    const fx = (formula: string, z?: any, t?: any) => ({ t: t || "n", v: t === "s" ? "" : 0, f: formula, z });
    const tempo = (str: any) => { const m = parseTime(str); return m == null ? null : m / 1440; };
    merges.push({ s: { r: 0, c: 0 }, e: { r: 0, c: 10 } });
    put(1, 1, txt(`CARTÃO DE PONTO — ${(f.funcionario || "").toUpperCase()} — ${MESES[f.mes - 1].toUpperCase()}/${f.ano}`));
    put(2, 1, txt("Funcionário:"));
    merges.push({ s: { r: 1, c: 1 }, e: { r: 1, c: 5 } });
    put(2, 2, txt(f.funcionario || ""));
    put(3, 1, txt("Empresa:"));
    merges.push({ s: { r: 2, c: 1 }, e: { r: 2, c: 5 } });
    put(3, 2, txt(`${emp.nome || ""}${emp.cidade ? " — " + emp.cidade + "/" + (emp.uf || "") : ""}`));
    put(1, 13, txt("PARÂMETROS (ajustáveis)"));
    put(2, 13, txt("Jornada Seg–Qui (h):")); put(2, 14, num(+jor.sem || 0));
    put(3, 13, txt("Jornada Sábado (h):")); put(3, 14, num(+jor.sab || 0));
    put(4, 13, txt("Tolerância diária (min):")); put(4, 14, num(+jor.tol || 0));
    put(5, 13, txt("Jornada Sexta (h):")); put(5, 14, num(+(jor.sex ?? jor.sem) || 0));
    put(6, 13, txt("Regra CLT: até 5 min de variação em cada marcação, limitado a este total por dia — Súmula 366/TST."));
    const HEADS = ["Data", "Dia da Semana", "Entrada Manhã", "Saída Manhã", "Entrada Tarde", "Saída Tarde", "Entrada Extra", "Saída Extra", "Horas Trabalhadas", "Jornada Prevista", "Saldo do Dia (c/ tolerância)"];
    HEADS.forEach((h, i) => put(4, i + 1, txt(h)));
    put(4, 12, txt("Aux"));
    const start = 5;
    for (let d = 1; d <= nDias; d++) {
      const r = start + d - 1;
      const dia = f.dias?.[d];
      const oc = dia?.oc || "";
      const temBatida = !!(dia && ["m", "t", "e"].some((k) => dia[k]?.[0] || dia[k]?.[1]));
      put(r, 1, { t: "d", v: new Date(f.ano, f.mes - 1, d), z: "dd/mm/yyyy" });
      put(r, 2, fx(`CHOOSE(WEEKDAY(A${r}),"Domingo","Segunda","Terça","Quarta","Quinta","Sexta","Sábado")`, "@", "s"));
      const raw = `(I${r}-J${r})`, tolr = `($N$4/1440)`;
      const adj = `IF(ABS(${raw})<=${tolr},0,${raw})`;
      const prevFx = `IF(WEEKDAY(A${r})=1,0,IF(WEEKDAY(A${r})=7,$N$3/24,IF(WEEKDAY(A${r})=6,$N$5/24,$N$2/24)))`;
      const jPrev = fer[d] ? num(0, "[h]:mm") : fx(prevFx, "[h]:mm");
      const faltaInj = oc === "FALTA (injustificada)";
      const ocLabel = oc && !faltaInj ? oc : (!oc && fer[d] && !temBatida ? `FERIADO (${fer[d]})` : null);
      if (ocLabel || faltaInj) {
        merges.push({ s: { r: r - 1, c: 2 }, e: { r: r - 1, c: 7 } });
        put(r, 3, txt(faltaInj ? oc : ocLabel));
        put(r, 9, num(0, "[h]:mm"));
        put(r, 10, faltaInj ? jPrev : num(0, "[h]:mm"));
      } else {
        const px: any = { m: [3, 4], t: [5, 6], e: [7, 8] };
        Object.keys(px).forEach((k) => {
          const vi = tempo(dia?.[k]?.[0]); const vo = tempo(dia?.[k]?.[1]);
          if (vi != null) put(r, px[k][0], num(vi, "hh:mm"));
          if (vo != null) put(r, px[k][1], num(vo, "hh:mm"));
        });
        put(r, 9, fx(`IF(AND(C${r}="",D${r}="",E${r}="",F${r}="",G${r}="",H${r}=""),"",IF(AND(C${r}<>"",D${r}<>""),MOD(D${r}-C${r},1),0)+IF(AND(E${r}<>"",F${r}<>""),MOD(F${r}-E${r},1),0)+IF(AND(G${r}<>"",H${r}<>""),MOD(H${r}-G${r},1),0))`, "[h]:mm"));
        put(r, 10, jPrev);
      }
      put(r, 11, fx(`IF(I${r}="",IF(J${r}=0,"0:00","-"&TEXT(J${r},"[h]:mm")),IF((${adj})=0,"0:00",IF((${adj})<0,"-","+")&TEXT(ABS(${adj}),"[h]:mm")))`, "@", "s"));
      put(r, 12, fx(`IF(I${r}="",-J${r}*24,(${adj})*24)`, "0.00"));
    }
    const last = start + nDias - 1;
    const sr = last + 2;
    merges.push({ s: { r: sr - 1, c: 0 }, e: { r: sr - 1, c: 1 } });
    put(sr, 1, txt("RESUMO DO MÊS"));
    put(sr + 1, 1, txt("Total Horas Trabalhadas:")); put(sr + 1, 2, fx(`SUM(I${start}:I${last})`, "[h]:mm"));
    put(sr + 2, 1, txt("Total Horas Previstas:")); put(sr + 2, 2, fx(`SUM(J${start}:J${last})`, "[h]:mm"));
    put(sr + 3, 1, txt("Saldo Final (horas):")); put(sr + 3, 2, fx(`SUM(L${start}:L${last})`, "0.00"));
    put(sr + 4, 1, txt("Saldo Final (hh:mm):")); put(sr + 4, 2, fx(`IF(B${sr + 3}<0,"-","+")&TEXT(ABS(B${sr + 3})/24,"[h]:mm")`, "@", "s"));
    put(sr + 5, 1, txt("Situação:")); put(sr + 5, 2, fx(`IF(B${sr + 3}>0,"Horas extras",IF(B${sr + 3}<0,"Horas faltantes","Em dia"))`, "@", "s"));
    const dr = sr + 7;
    const ntMin = totaisDe(f).nt || 0;
    merges.push({ s: { r: dr - 1, c: 0 }, e: { r: dr - 1, c: 1 } });
    put(dr, 1, txt("EXTRAS, NOTURNAS E FALTAS (sem compensar entre si)"));
    put(dr + 1, 1, txt("Total Horas Extras:")); put(dr + 1, 2, fx(`SUMIF(L${start}:L${last},">0")/24`, "[h]:mm"));
    put(dr + 2, 1, txt("Total Horas Noturnas (22h–5h):")); put(dr + 2, 2, num(ntMin / 1440, "[h]:mm"));
    put(dr + 3, 1, txt("Total Horas Faltantes:")); put(dr + 3, 2, fx(`ABS(SUMIF(L${start}:L${last},"<0"))/24`, "[h]:mm"));
    ws["!ref"] = `A1:N${dr + 3}`;
    ws["!merges"] = merges;
    ws["!cols"] = [{ wch: 12 }, { wch: 13 }, { wch: 13 }, { wch: 12 }, { wch: 13 }, { wch: 12 }, { wch: 13 }, { wch: 12 }, { wch: 16 }, { wch: 15 }, { wch: 14 }, { wch: 6, hidden: true }, { wch: 20 }, { wch: 8 }];
    return { ws };
  }
  const nomeAbaLimpo = (t: any) => String(t || "Ponto").replace(/[\\/?*\[\]:]/g, "").slice(0, 28) || "Ponto";
  function exportXLSX(f: any) {
    const emp = empresaDo(f) || {} as any;
    const { ws } = montarAba(f);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, nomeAbaLimpo(f.funcionario));
    const fname = `ponto_${(emp.nome || "empresa").replace(/\s+/g, "_")}_${(f.funcionario || "func").replace(/\s+/g, "_")}_${pad2(f.mes)}_${f.ano}.xlsx`;
    XLSX.writeFile(wb, fname);
    autoSalvar(emp.nome || "sem-empresa", f.ano, f.mes, fname, xlsxBlob(wb, XLSX));
  }
  function exportMes(emp: any, lista: any[], mes: number, ano: number) {
    const wb = XLSX.utils.book_new();
    const usados: any = {};
    [...lista].sort((a, b) => (a.funcionario || "").localeCompare(b.funcionario || "")).forEach((f) => {
      const { ws } = montarAba(f);
      let nome = nomeAbaLimpo(f.funcionario);
      if (usados[nome] != null) { usados[nome] += 1; nome = `${nome.slice(0, 25)}_${usados[nome]}`; } else usados[nome] = 0;
      XLSX.utils.book_append_sheet(wb, ws, nome);
    });
    const fname = `ponto_${(emp?.nome || "empresa").replace(/\s+/g, "_")}_${pad2(mes)}_${ano}_todas.xlsx`;
    XLSX.writeFile(wb, fname);
    autoSalvar(emp?.nome || "sem-empresa", ano, mes, fname, xlsxBlob(wb, XLSX));
  }
  function exportResumoMes(emp: any, lista: any[], mes: number, ano: number) {
    const rows: any[] = [
      ["RESUMO MENSAL DE PONTO"],
      [`Empresa: ${emp?.nome || "—"}  ·  ${emp?.cidade || ""}/${emp?.uf || ""}`],
      [`Competência: ${MESES[mes - 1]}/${ano}`],
      ["Tolerância diária conforme Súmula 366 TST · extras e faltas sem compensar entre si"],
      [],
      ["Funcionário", "Setor", "Trabalhado", "Previsto", "Extras", "Noturnas", "Faltas", "Saldo", "Situação", "Status da ficha"]
    ];
    let tw = 0, tp = 0, tex = 0, tnt = 0, tfa = 0;
    [...lista].sort((a, b) => (a.funcionario || "").localeCompare(b.funcionario || "")).forEach((f) => {
      const t = totaisDe(f);
      tw += t.tw; tp += t.tp; tex += t.ex; tnt += (t.nt || 0); tfa += t.fa;
      rows.push([f.funcionario || "—", f.setor || "—", fmtHM(t.tw), fmtHM(t.tp), fmtHM(t.ex), fmtHM(t.nt || 0), fmtHM(t.fa), fmtHM(t.liq, true),
        t.liq > 0 ? "Horas extras" : t.liq < 0 ? "Horas faltantes" : "Em dia",
        f.status === "fechada" ? "Fechada" : "Rascunho"]);
    });
    rows.push([]);
    rows.push(["TOTAL", "", fmtHM(tw), fmtHM(tp), fmtHM(tex), fmtHM(tnt), fmtHM(tfa), fmtHM(tw - tp, true), "", `${lista.length} ficha(s)`]);
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = [{ wch: 28 }, { wch: 18 }, { wch: 11 }, { wch: 10 }, { wch: 9 }, { wch: 10 }, { wch: 9 }, { wch: 9 }, { wch: 16 }, { wch: 14 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Resumo");
    const fname = `resumo_${(emp?.nome || "empresa").replace(/\s+/g, "_")}_${pad2(mes)}_${ano}.xlsx`;
    XLSX.writeFile(wb, fname);
    autoSalvar(emp?.nome || "sem-empresa", ano, mes, fname, xlsxBlob(wb, XLSX));
  }
  const abrirLancamento = (emp: any, fu: any, mes: number, ano: number) => {
    setDraft({
      id: uuid(), empresaId: emp.id,
      funcionarioId: fu?.id || "", funcionario: fu?.nome || "",
      setor: "",
      mes, ano,
      jornada: { sem: fu?.jSem ?? emp.jSem, sex: fu?.jSex ?? emp.jSex, sab: fu?.jSab ?? emp.jSab, tol: fu?.tol ?? emp.tol, confirmada: false },
      dias: {}, obs: [], status: "rascunho", fechadaEm: null
    });
    setFotos([]); setFechadaAgora(false); setErroIA(""); setView("lancar");
  };

  /* ================= NAV / SIDEBAR ================= */
  const NAV: any[] = [
    { setor: "", itens: [
      ["painel", "Painel", LayoutDashboard],
    ]},
    ...(canSeeRh ? [{ setor: "Departamento Pessoal", itens: [
      ["lancar", "Lançar ponto", Camera],
      
      ["recibos", "Recibos", Receipt],
      ["empresas", "Empresas", Building2],
      ["arquivos", "Arquivos", FolderOpen],
    ]}] : []),
    { setor: "Em breve", collapsible: true, itens: [
      ["contabil", "Contábil", Landmark, { travado: true }],
      ["fiscal", "Fiscal", Percent, { travado: true }],
      ["rural", "Rural", Tractor, { travado: true }],
    ]},
    { setor: "Sistema", itens: [
      ["config", "Configurações", Key],
    ]},

  ];
  const CTX: any = {
    painel: ["Painel", "Visão geral do escritório"],
    lancar: ["Lançar ponto", "Da foto do cartão à apuração conferida"],
    empresas: ["Empresas", "Gaveteiro de clientes e funcionários"],
    fichas: ["Fichas", "Apurações arquivadas por empresa e mês"],
    recibos: ["Recibos", "Emissão de recibo de pagamento em PDF"],
    dsr: ["Calculadora DSR", "Descanso semanal remunerado"],
    fechamento: ["Fechamento do mês", "Quem já fechou e quem falta na competência"],
    extrato: ["Extrato do funcionário", "Banco de horas acumulado, mês a mês"],
    backup: ["Backup e dados", "Exportar e restaurar tudo em um arquivo"],
    config: ["Configurações", "Chave da IA, backup e usuários"],
    arquivos: ["Arquivos", "Anexos e exportações do escritório"],
    usuarios: ["Usuários", "Gerenciamento de acessos e papéis"],
  };

  const Sidebar = (
    <aside className={`side ${sideAberta ? "" : "collapsed"}`} aria-label="Navegação principal">
      <div className="side-top">
        <div className="logo" aria-hidden="true"><span>B</span></div>
        <span className="brand-txt logo-name">Barth Ribeiro RH</span>
        <button className="side-toggle" aria-label={sideAberta ? "Recolher menu (Ctrl+B)" : "Expandir menu (Ctrl+B)"} aria-pressed={!sideAberta} aria-keyshortcuts="Control+B" title={sideAberta ? "Recolher (Ctrl+B)" : "Expandir (Ctrl+B)"}
          onClick={alternarSide}>
          {sideAberta ? <PanelLeftClose size={18} /> : <PanelLeft size={18} />}
        </button>
      </div>
      <button className="acct" title="Conta do escritório" aria-label="Conta do escritório">
        <span className="acct-badge" aria-hidden="true">BR</span>
        <span className="brand-txt" style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
          <span className="acct-name">Escritório</span>
          <span className="acct-sub">Departamento Pessoal</span>
        </span>
        <ChevronDown size={15} className="brand-txt acct-caret" aria-hidden="true" />
      </button>
      <nav className="nav-list" aria-label="Módulos" style={{ display: "flex", flexDirection: "column" }}>
        {NAV.map(({ setor, itens, collapsible }: any, si: number) => {
          const aberto = collapsible ? emBreveAberto : true;
          const noRodape = setor === "Sistema";
          return (
            <div key={setor || `s${si}`} className="nav-sector" role="group" aria-label={setor || undefined} style={noRodape ? { marginTop: "auto" } : undefined}>
              {setor ? (
                collapsible ? (
                  <button
                    type="button"
                    className="nav-sector-lbl brand-txt"
                    aria-expanded={aberto}
                    onClick={() => setEmBreveAberto((v) => !v)}
                    style={{ display: "flex", alignItems: "center", gap: 6, background: "transparent", border: 0, cursor: "pointer", width: "100%", textAlign: "left" }}
                  >
                    <ChevronDown size={12} style={{ transform: aberto ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform .15s" }} aria-hidden="true" />
                    <span>{setor}</span>
                  </button>
                ) : (
                  <div className="nav-sector-lbl brand-txt">{setor}</div>
                )
              ) : null}
              {aberto && itens.map(([k, n, Icon, opts]: any) => opts?.travado ? (
                <button key={k} className="nav-item locked" aria-disabled="true" tabIndex={-1}
                  title="Módulo em desenvolvimento — chega nas próximas fases do sistema">
                  <Icon size={18} aria-hidden="true" /> <span className="txt brand-txt">{n}</span>
                  <Lock size={13} className="lockic" aria-hidden="true" />
                </button>
              ) : opts?.link ? (
                <Link
                  key={k}
                  to={opts.link}
                  className="nav-item"
                  title={n}
                  style={{ textDecoration: "none" }}
                >
                  <Icon size={18} aria-hidden="true" /> <span className="txt brand-txt">{n}</span>
                </Link>
              ) : (
                <button key={k} className={`nav-item ${(view === k || (opts?.cfgTab && view === "config" && cfgTab === opts.cfgTab)) ? "on" : ""}`} title={n}
                  aria-current={view === k ? "page" : undefined}
                  onClick={() => {
                    setEditEmp(null);
                    if (opts?.cfgTab) { setView("config"); setCfgTab(opts.cfgTab); }
                    else { setView(k); }
                  }}>
                  <Icon size={18} aria-hidden="true" /> <span className="txt brand-txt">{n}</span>
                </button>
              ))}
            </div>
          );
        })}
      </nav>
      <div className="side-foot">
        <button className="acct foot-acct" title={tema === "escuro" ? "Tema claro" : "Tema escuro"} aria-label={tema === "escuro" ? "Ativar tema claro" : "Ativar tema escuro"} onClick={alternarTema}>
          {tema === "escuro" ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
          <span className="acct-name brand-txt">{tema === "escuro" ? "Tema claro" : "Tema escuro"}</span>
        </button>
      </div>
    </aside>
  );

  /* ---------- EMPRESAS ---------- */
  const renderEmpresas = () => {
    const form = empForm, setForm = setEmpForm;
    const fd = efDia, setFd = setEfDia, fm = efMes, setFm = setEfMes, fn = efNome, setFn = setEfNome;
    const drawerAberto = novaEmpAberta || !!editEmp;
    const fecharDrawer = () => { setNovaEmpAberta(false); setEditEmp(null); setEmpForm(empFormVazio()); };
    const abrirNova = () => { setEditEmp(null); setEmpForm(empFormVazio()); setNovaEmpAberta(true); };
    const incluirOcorrencia = () => {
      const nome = limparNome(novaOc.nome);
      if (!nome) return;
      // `mesmoNome` também ignora acento: "Descanso obrigatorio" digitado sem o
      // acento é a mesma ocorrência que "Descanso obrigatório", e cadastrar as
      // duas daria duas linhas no menu para a mesma coisa.
      const igual = mesmoNome;
      // Nome da CLT não pode ser recriado: OC_ZERA decide primeiro, então o
      // cadastro seria ignorado pela apuração e a tela mentiria.
      if (OCORRENCIAS.some((o) => o && igual(o, nome))) {
        setErroOc(`"${nome}" já é uma ocorrência da CLT e vale para todas as empresas.`);
        return;
      }
      if ((form.ocorrencias || []).some((o: OcorrenciaEmpresa) => igual(o.nome, nome))) {
        setErroOc(`Esta empresa já tem uma ocorrência chamada "${nome}".`);
        return;
      }
      setErroOc("");
      setForm({ ...form, ocorrencias: [...(form.ocorrencias || []), { nome, efeito: novaOc.efeito }] });
      setNovaOc({ nome: "", efeito: "abona" });
    };
    /**
     * Cria o grupo no banco e já o seleciona na empresa que está aberta.
     *
     * Grava na hora, e não junto com a empresa: `empresas.grupo_id` é chave
     * estrangeira, então o grupo precisa existir antes de alguém apontar para
     * ele. Guardar "grupo a criar" no formulário daria uma gravação em duas
     * etapas que falha pela metade.
     */
    const criarGrupo = async () => {
      const nome = limparNome(nomeGrupoNovo);
      if (!nome) { setErroGrupo("Dê um nome ao grupo."); return; }
      if (grupos.some((g) => mesmoNome(g.nome, nome))) {
        setErroGrupo(`Já existe um grupo chamado "${nome}".`);
        return;
      }
      try {
        setErroGrupo("");
        const g = await upsertGrupo({ nome });
        setGrupos([...grupos, g].sort((a, b) => a.nome.localeCompare(b.nome)));
        setForm({ ...form, grupoId: g.id });
        setCriandoGrupo(false);
        setNomeGrupoNovo("");
      } catch (e: any) {
        setErroGrupo(e?.message || "Falha ao criar o grupo.");
      }
    };

    const salvar = () => {
      if (!limparNome(form.nome)) return;
      /*
       * O nome era gravado cru: o `trim()` daqui só servia para conferir se
       * estava vazio. Foi assim que uma "The Best " com espaço no fim entrou no
       * cadastro — idêntica às outras na tela, e em outro lugar na ordenação.
       */
      const e = {
        ...form,
        id: form.id || uuid(),
        nome: limparNome(form.nome),
        cidade: limparNome(form.cidade),
        jSem: +form.jSem || 0, jSex: +form.jSex || 0, jSab: +form.jSab || 0, tol: +form.tol || 0,
      };
      const arr = empresas.filter((x: any) => x.id !== e.id); arr.push(e);
      arr.sort((a: any, b: any) => a.nome.localeCompare(b.nome));
      salvarEmpresas(arr); fecharDrawer();
    };

    const q = (buscaEmp || "").trim().toLowerCase();
    const norm = (s: string) => (s || "").toLowerCase();
    const empresasFiltradas = !q ? empresas : empresas.filter((e: any) => {
      if (norm(e.nome).includes(q) || norm(e.cidade).includes(q)) return true;
      return (e.funcionarios || []).some((fu: any) => norm(fu.nome).includes(q));
    });
    const totalFunc = empresas.reduce((acc: number, e: any) => acc + (e.funcionarios?.length || 0), 0);

    const iniciais = (nome: string) => (nome || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join("") || "?";
    const destacar = (texto: string) => {
      if (!q) return texto;
      const idx = norm(texto).indexOf(q);
      if (idx < 0) return texto;
      return (<>{texto.slice(0, idx)}<mark style={{ background: "#F3E4B5", color: "inherit", padding: 0 }}>{texto.slice(idx, idx + q.length)}</mark>{texto.slice(idx + q.length)}</>);
    };

    const drawerRodape = (
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", width: "100%" }}>
        <button className="btn ghost" onClick={fecharDrawer}>Cancelar</button>
        {canEmpEditar && <button className="btn" onClick={salvar}><CheckCircle2 size={14} /> Salvar empresa</button>}
      </div>
    );

    return (<>
      <div className="card">
        <div style={{ display: "flex", alignItems: "flex-start", gap: 16, flexWrap: "wrap", justifyContent: "space-between" }}>
          <div style={{ minWidth: 220 }}>
            <h2 style={{ margin: 0 }}>Empresas</h2>
            <p className="lbl" style={{ marginTop: 4 }}>{empresas.length} empresa(s) · {totalFunc} funcionário(s)</p>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <div className="searchbar" style={{ minWidth: 260 }}>
              <Search size={16} style={{ opacity: .5, flexShrink: 0 }} />
              <input value={buscaEmp} onChange={(e) => setBuscaEmp(e.target.value)} placeholder="Buscar empresa ou funcionário…" />
              {buscaEmp && <button className="mini-x" aria-label="Limpar busca" onClick={() => setBuscaEmp("")}><X size={14} /></button>}
            </div>
            {/*
              * O botão só existe se houver grupo cadastrado: sem grupo nenhum
              * ele não faria nada e só ocuparia espaço explicando um conceito
              * que aquele escritório ainda não usa.
              */}
            {grupos.length > 0 && (
              <button
                className={`btn ${agrupar ? "" : "ghost"}`}
                data-testid="alternar-agrupar"
                aria-pressed={agrupar}
                title={agrupar
                  ? "Desligar: volta à ordem alfabética pura"
                  : "Ligar: põe as empresas do mesmo grupo lado a lado"}
                onClick={() => setAgrupar((v) => { const nv = !v; stSet("cp_agrupar", nv); return nv; })}
              >
                <Landmark size={14} /> {agrupar ? "Agrupado" : "Agrupar"}
              </button>
            )}
            {canEmpCriar && <button className="btn" onClick={abrirNova}><Plus size={14} /> Nova empresa</button>}
          </div>
        </div>
      </div>

      {!empresas.length ? (
        <div className="card">
          <EstadoVazio
            icone={Building2}
            titulo="Nenhuma empresa ainda"
            descricao="Cadastre a primeira empresa cliente para começar a lançar pontos e emitir recibos."
            acao={canEmpCriar ? <button className="btn" onClick={abrirNova}><Plus size={14} /> Nova empresa</button> : undefined}
          />
        </div>
      ) : !empresasFiltradas.length ? (
        <div className="card">
          <EstadoVazio icone={Search} titulo={`Nada encontrado para "${buscaEmp}".`} descricao="Tente outro termo — a busca cobre empresa, cidade e nome de funcionário." />
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {(() => {
          const grupoDe = (x: any) => grupos.find((g) => g.id === x?.grupoId) || null;
          const cartaoEmpresa = (e: any) => {
            const gAtual = grupoDe(e);
            const fs = e.funcionarios || [];
            const fsFiltrados = q ? fs.filter((fu: any) => norm(fu.nome).includes(q) || norm(e.nome).includes(q) || norm(e.cidade).includes(q)) : fs;
            const aberto = gaveta === e.id;
            const inativos = fs.length - ativos(fs).length;
            const resumo = `${e.cidade || "—"}/${e.uf} · padrão ${e.jSem}/${e.jSex}/${e.jSab}h · ${ativos(fs).length} func.${inativos ? ` · ${inativos} inativo${inativos > 1 ? "s" : ""}` : ""}`;
            return (
              <CardRecolhivel
                key={e.id}
                open={aberto}
                onOpenChange={(v) => setGaveta(v ? e.id : null)}
                titulo={destacar(e.nome)}
                resumo={resumo}
                acoesCabecalho={
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    {/*
                      * A etiqueta do grupo aparece SEMPRE, agrupado ou não.
                      *
                      * Com o agrupamento desligado as empresas do mesmo dono
                      * ficam espalhadas pela ordem alfabética, e sem a etiqueta
                      * não haveria como saber que andam juntas — a informação
                      * existiria só na ordem, que é justamente o que a pessoa
                      * pode ter desligado.
                      */}
                    {gAtual && (
                      <span data-testid={`grupo-tag-${e.id}`} title={`Grupo ${gAtual.nome}`}
                        style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 8px", borderRadius: 999, background: "var(--surface-2, rgba(0,0,0,0.05))", color: "var(--ink-soft)", fontSize: 11, fontWeight: 600 }}>
                        <Landmark size={11} /> {gAtual.nome}
                      </span>
                    )}
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "2px 10px", borderRadius: 999, background: "rgba(197,160,76,0.12)", color: "#7A5E22", fontSize: 12, fontWeight: 600 }}>
                      <Users size={12} /> {fs.length}
                    </span>
                  </span>
                }
              >
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  {fsFiltrados.length ? fsFiltrados.map((fu: any) => (
                    <div
                      key={fu.id}
                      className="group"
                      onClick={() => canFuncEditar && setFuncForm({ empresaId: e.id, id: fu.id, nome: fu.nome, jSem: fu.jSem, jSex: fu.jSex, jSab: fu.jSab, tol: fu.tol, salario: fu.salario ?? "", status: fu.status, admissao: fu.admissao ?? null, demissao: fu.demissao ?? null })}
                      style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 8px", borderRadius: 8, cursor: canFuncEditar ? "pointer" : "default" }}
                      onMouseEnter={(ev) => (ev.currentTarget.style.background = "rgba(0,0,0,0.03)")}
                      onMouseLeave={(ev) => (ev.currentTarget.style.background = "transparent")}
                    >
                      <div style={{ width: 36, height: 36, borderRadius: "50%", background: "linear-gradient(135deg, #F3E4B5, #C5A04C)", color: "#3a2c0e", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 13, flexShrink: 0 }}>
                        {iniciais(fu.nome)}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600, color: "var(--ink)", fontFamily: "'Fraunces', ui-serif, Georgia, serif" }}>{destacar(fu.nome)}</div>
                        <div className="lbl" style={{ marginTop: 2, textTransform: "none", letterSpacing: 0 }}>{fu.jSem}h seg–qui · {fu.jSex}h sex · {fu.jSab}h sáb · tol {fu.tol}min</div>
                      </div>
                      <div className="mono" style={{ fontWeight: 600, color: fu.salario ? "var(--ink)" : "var(--ink-soft)", fontSize: 14, marginRight: 8 }}>
                        {fu.salario ? brl(fu.salario) : <span style={{ fontFamily: "Inter, system-ui, sans-serif", fontSize: 12, color: "var(--ink-soft)", fontWeight: 400 }}>— sem salário</span>}
                      </div>
                      <div style={{ display: "flex", gap: 4, opacity: 0.6 }} onClick={(ev) => ev.stopPropagation()}>
                        <button className="btn ghost sm" title="Ver extrato" onClick={() => { setExtr({ empresaId: e.id, funcionarioId: fu.id }); setView("extrato"); }}><History size={13} /></button>
                        {canFuncEditar && <button className="btn ghost sm" title="Editar" onClick={() => setFuncForm({ empresaId: e.id, id: fu.id, nome: fu.nome, jSem: fu.jSem, jSex: fu.jSex, jSab: fu.jSab, tol: fu.tol, salario: fu.salario ?? "", status: fu.status, admissao: fu.admissao ?? null, demissao: fu.demissao ?? null })}><Pencil size={13} /></button>}
                        {canFuncExcluir && <button className="btn ghost sm" title="Remover" onClick={() => pedirConfirmacao(`Remover ${fu.nome}?`, () => salvarFuncionario(e.id, null, fu.id))}><Trash2 size={13} /></button>}
                      </div>
                    </div>
                  )) : (
                    <div style={{ padding: "12px 4px" }}>
                      <EstadoVazio
                        icone={Users}
                        titulo="Nenhum funcionário ainda"
                        descricao="Cadastre o primeiro funcionário para começar a lançar pontos."
                        acao={canFuncCriar ? <button className="btn ghost sm" onClick={() => setFuncForm({ empresaId: e.id, nome: "", jSem: e.jSem, jSex: e.jSex, jSab: e.jSab, tol: e.tol, salario: "", status: "ativo", admissao: null, demissao: null })}><Plus size={13} /> Adicionar funcionário</button> : undefined}
                      />
                    </div>
                  )}
                  {fsFiltrados.length > 0 && canFuncCriar && (
                    <button className="btn ghost sm" style={{ alignSelf: "flex-start", marginTop: 6 }} onClick={() => setFuncForm({ empresaId: e.id, nome: "", jSem: e.jSem, jSex: e.jSex, jSab: e.jSab, tol: e.tol, salario: "", status: "ativo", admissao: null, demissao: null })}>
                      <Plus size={13} /> Adicionar funcionário
                    </button>
                  )}
                </div>
                {(() => {
                  const empFichas = fichas.filter((fx: any) => fx.empresaId === e.id);
                  if (empFichas.length === 0) return null;
                  const aberto = fichasEmpAberto === e.id;
                  const porMes: any = {};
                  empFichas.forEach((fx: any) => { const k = `${fx.ano}-${pad2(fx.mes)}`; (porMes[k] = porMes[k] || []).push(fx); });
                  const chaves = Object.keys(porMes).sort().reverse();
                  return (
                    <div style={{ marginTop: 12, borderTop: "1px solid var(--line)", paddingTop: 10 }}>
                      <button type="button" onClick={() => setFichasEmpAberto(aberto ? null : e.id)}
                        style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", background: "transparent", border: 0, cursor: "pointer", padding: "6px 4px", textAlign: "left" }}>
                        <ChevronDown size={14} style={{ transform: aberto ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform .15s" }} />
                        <CalendarDays size={14} style={{ opacity: .7 }} />
                        <span style={{ fontWeight: 600, fontFamily: "'Fraunces', ui-serif, Georgia, serif" }}>Fichas ({empFichas.length})</span>
                        <span className="lbl" style={{ textTransform: "none", letterSpacing: 0 }}>· {chaves.length} competência(s)</span>
                      </button>
                      {aberto && (
                        <div style={{ marginTop: 8, paddingLeft: 22 }}>
                          {chaves.map((k) => {
                            const [a, m] = k.split("-");
                            return (
                              <div key={k} style={{ marginBottom: 10 }}>
                                <div className="lbl" style={{ marginBottom: 4, borderBottom: "1px dashed var(--line)", paddingBottom: 3 }}>{MESES[+m - 1]} / {a} · {porMes[k].length} ficha(s)</div>
                                {porMes[k].sort((x: any, y: any) => (x.funcionario || "").localeCompare(y.funcionario || "")).map((fx: any) => {
                                  const t = totaisDe(fx);
                                  return (
                                    <div key={fx.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 4px", fontSize: 13 }}>
                                      <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                        <strong>{fx.funcionario || "—"}</strong>
                                        <span className="lbl" style={{ textTransform: "none", letterSpacing: 0, marginLeft: 6 }}>saldo {fmtHM(t.liq, true)}</span>
                                      </span>
                                      <span className={`stamp ${fx.status === "fechada" ? "green" : ""}`} style={{ fontSize: 9, padding: "3px 6px" }}>{fx.status === "fechada" ? "Fechada" : "Rascunho"}</span>
                                      <button className="btn ghost sm" title="Abrir ficha" onClick={(ev) => { ev.stopPropagation(); setDraft(fx); setFotos([]); setFechadaAgora(false); setView("lancar"); }}><Pencil size={13} /></button>
                                      <button className="btn ghost sm" title="Gerar recibo desta ficha" onClick={(ev) => { ev.stopPropagation(); abrirReciboDaFicha(fx); }}><Receipt size={13} /></button>
                                      <button className="btn ghost sm" title="Baixar XLSX" onClick={(ev) => { ev.stopPropagation(); exportXLSX(fx); }}><FileDown size={13} /></button>
                                    </div>
                                  );
                                })}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()}
                <hr className="hr" />
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                  {canEmpEditar && <button className="btn ghost sm" onClick={() => setEditEmp(e)}><Pencil size={13} /> Editar empresa</button>}
                  {canEmpExcluir && <button className="btn ghost sm" title="Excluir empresa" onClick={() => { setExcluirEmp(e); setExcluirEmpTxt(""); }}><Trash2 size={13} /></button>}
                </div>
              </CardRecolhivel>
            );
          };

          if (!agrupar) return empresasFiltradas.map(cartaoEmpresa);

          /*
           * Modo agrupado: o grupo é UMA entrada, com as empresas dentro.
           *
           * A primeira versão só reordenava e punha um cabeçalho entre os
           * cartões. Continuavam oito cartões soltos na tela, e o escritório
           * pediu o contrário: ver "Grupo Passos" fechado e abrir para achar
           * as quatro. Grupo é como a pessoa pensa no cliente — quatro CNPJs
           * do mesmo dono são um cliente só na cabeça de quem atende.
           *
           * Grupo e empresa solta entram na MESMA ordenação alfabética, pelo
           * nome. Pôr todos os grupos no topo faria as soltas mudarem de lugar
           * ao se criar um grupo qualquer — que é exatamente o susto que
           * começou esta conversa.
           */
          const usados = grupos.filter((g) => empresasFiltradas.some((e: any) => e.grupoId === g.id));
          const soltas = empresasFiltradas.filter((e: any) => !grupoDe(e));
          const entradas: Array<{ chave: string; nome: string; grupo?: any; empresa?: any }> = [
            ...usados.map((g) => ({ chave: `g:${g.id}`, nome: g.nome, grupo: g })),
            ...soltas.map((e: any) => ({ chave: `e:${e.id}`, nome: String(e.nome || ""), empresa: e })),
          ].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

          return entradas.map((it) => {
            if (it.empresa) return cartaoEmpresa(it.empresa);
            const g = it.grupo;
            /*
             * Ordena por nome E cidade: o cadastro real tem três "The Best"
             * que só se distinguem pela cidade. Ordenar só por nome deixaria
             * as três em ordem imprevisível, e nenhuma delas identificável.
             */
            const membros = empresasFiltradas
              .filter((e: any) => e.grupoId === g.id)
              .sort((a: any, b: any) =>
                String(a.nome || "").localeCompare(String(b.nome || ""), "pt-BR")
                || String(a.cidade || "").localeCompare(String(b.cidade || ""), "pt-BR"));
            const totalFunc = membros.reduce((n: number, e: any) => n + ativos(e.funcionarios || []).length, 0);
            // Busca ativa abre tudo: esconder o resultado atrás de um clique
            // faz a busca parecer que não achou nada.
            const abertoG = !!q || !gruposFechados.includes(g.id);
            return (
              <div key={it.chave} data-testid={`grupo-card-${g.id}`}>
                <CardRecolhivel
                  open={abertoG}
                  onOpenChange={(v) => setGruposFechados((atual) => {
                    const novo = v ? atual.filter((x) => x !== g.id) : [...atual, g.id];
                    stSet("cp_grupos_fechados", novo);
                    return novo;
                  })}
                  tone="primary"
                  titulo={<span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><Landmark size={15} /> Grupo {g.nome}</span>}
                  resumo={`${membros.length} empresa${membros.length > 1 ? "s" : ""} · ${totalFunc} func.`}
                  acoesCabecalho={
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "2px 10px", borderRadius: 999, background: "rgba(197,160,76,0.12)", color: "#7A5E22", fontSize: 12, fontWeight: 600 }}>
                      <Building2 size={12} /> {membros.length}
                    </span>
                  }
                >
                  {/* Recuo à esquerda com fio: é o que faz "dentro do grupo"
                      ser lido como dentro, e não como mais uma lista. */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 10, paddingLeft: 12, borderLeft: "2px solid var(--line)" }}>
                    {membros.map(cartaoEmpresa)}
                  </div>
                </CardRecolhivel>
              </div>
            );
          });
          })()}
        </div>
      )}

      <DrawerLateral
        open={drawerAberto}
        onOpenChange={(v) => { if (!v) fecharDrawer(); }}
        titulo={editEmp ? "Editar empresa" : "Nova empresa"}
        descricao={editEmp ? form.nome : "Preencha os dados da empresa cliente."}
        largura="lg"
        rodape={drawerRodape}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <CardRecolhivel titulo="Dados" defaultOpen resumo={`${form.nome || "—"} · ${form.cidade || "—"}/${form.uf}`}>
            <div className="grid g3">
              <div className="fld"><span className="lbl">Nome da empresa</span><input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} placeholder="Ex.: Mercado Bom Preço LTDA" /></div>
              <div className="fld"><span className="lbl">Cidade</span><input value={form.cidade} onChange={(e) => setForm({ ...form, cidade: e.target.value })} placeholder="Para feriados municipais" /></div>
              <div className="fld"><span className="lbl">UF</span><select value={form.uf} onChange={(e) => setForm({ ...form, uf: e.target.value })}>{UFS.map((u) => <option key={u}>{u}</option>)}</select></div>
            </div>

            {/*
              * Grupo: empresas do mesmo dono andam juntas no Painel.
              *
              * O "criar novo" fica embutido no próprio seletor porque cadastrar
              * grupo é raro e sempre acontece no meio de outra tarefa — mandar a
              * pessoa a outra tela para voltar depois é o caminho de perder o
              * que ela estava fazendo.
              */}
            <div className="grid g2" style={{ marginTop: 10 }}>
              <div className="fld"><span className="lbl">Grupo</span>
                <select
                  data-testid="empresa-grupo"
                  value={criandoGrupo ? "__novo" : (form.grupoId || "")}
                  onChange={(e) => {
                    if (e.target.value === "__novo") { setCriandoGrupo(true); setNomeGrupoNovo(""); return; }
                    setCriandoGrupo(false);
                    setForm({ ...form, grupoId: e.target.value || null });
                  }}
                >
                  <option value="">— sem grupo —</option>
                  {grupos.map((g) => <option key={g.id} value={g.id}>{g.nome}</option>)}
                  <option value="__novo">+ criar novo grupo…</option>
                </select>
              </div>
              {criandoGrupo && (
                <div className="fld"><span className="lbl">Nome do grupo novo</span>
                  <div style={{ display: "flex", gap: 6 }}>
                    <input style={{ flex: 1 }} value={nomeGrupoNovo} placeholder="Ex.: Grupo Passos"
                      data-testid="grupo-novo-nome"
                      onChange={(e) => setNomeGrupoNovo(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void criarGrupo(); } }} />
                    <button className="btn sm" data-testid="grupo-novo-criar" onClick={() => void criarGrupo()}>Criar</button>
                    <button className="btn ghost sm" onClick={() => { setCriandoGrupo(false); setNomeGrupoNovo(""); }}>Cancelar</button>
                  </div>
                </div>
              )}
            </div>
            {erroGrupo && <p className="reason" data-testid="grupo-erro" style={{ marginTop: 8 }}>{erroGrupo}</p>}
          </CardRecolhivel>

          <CardRecolhivel titulo="Jornada padrão" defaultOpen={!editEmp} resumo={`${form.jSem}h seg–qui · ${form.jSex}h sex · ${form.jSab}h sáb · tol ${form.tol}min`}>
            <p className="lbl" style={{ textTransform: "none", letterSpacing: 0, marginBottom: 10 }}>Pré-preenche cada funcionário novo desta empresa.</p>
            <div className="grid g4">
              <div className="fld"><span className="lbl">Seg–qui (h)</span><input className="mono" type="number" step="0.5" value={form.jSem} onChange={(e) => setForm({ ...form, jSem: e.target.value })} /></div>
              <div className="fld"><span className="lbl">Sexta (h)</span><input className="mono" type="number" step="0.5" value={form.jSex} onChange={(e) => setForm({ ...form, jSex: e.target.value })} /></div>
              <div className="fld"><span className="lbl">Sábado (h)</span><input className="mono" type="number" step="0.5" value={form.jSab} onChange={(e) => setForm({ ...form, jSab: e.target.value })} /></div>
              <div className="fld"><span className="lbl">Tolerância (min)</span><input className="mono" type="number" value={form.tol} onChange={(e) => setForm({ ...form, tol: e.target.value })} /></div>
            </div>
            <div style={{ display: "flex", gap: 18, marginTop: 14, flexWrap: "wrap" }}>
              <label style={{ display: "flex", gap: 7, alignItems: "center", cursor: "pointer" }}><input type="checkbox" checked={form.corpus} onChange={(e) => setForm({ ...form, corpus: e.target.checked })} /> Observa Corpus Christi</label>
              <label style={{ display: "flex", gap: 7, alignItems: "center", cursor: "pointer" }}><input type="checkbox" checked={form.carnaval} onChange={(e) => setForm({ ...form, carnaval: e.target.checked })} /> Observa Carnaval (seg/ter)</label>
            </div>
          </CardRecolhivel>

          <CardRecolhivel titulo={`Feriados municipais (${form.feriadosExtras.length})`} resumo={form.feriadosExtras.length ? form.feriadosExtras.map((f: any) => `${pad2(f.dia)}/${pad2(f.mes)}`).join(", ") : "Nenhum — os nacionais são automáticos."}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-end" }}>
              <div className="fld" style={{ width: 70 }}><span className="lbl">Dia</span><input className="mono" type="number" min="1" max="31" value={fd} onChange={(e) => setFd(e.target.value)} /></div>
              <div className="fld" style={{ width: 70 }}><span className="lbl">Mês</span><input className="mono" type="number" min="1" max="12" value={fm} onChange={(e) => setFm(e.target.value)} /></div>
              <div className="fld" style={{ flex: 1, minWidth: 160 }}><span className="lbl">Nome</span><input value={fn} onChange={(e) => setFn(e.target.value)} placeholder="Ex.: Aniversário da cidade" /></div>
              <button className="btn ghost sm" onClick={() => { if (+fd && +fm) { setForm({ ...form, feriadosExtras: [...form.feriadosExtras, { dia: +fd, mes: +fm, nome: fn || "Feriado local" }] }); setFd(""); setFm(""); setFn(""); } }}><Plus size={13} /> Incluir</button>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
              {form.feriadosExtras.map((f: any, i: number) => (
                <span key={i} className="fer-tag"><span className="num">{pad2(f.dia)}/{pad2(f.mes)}</span> {f.nome}
                  <button className="mini-x" aria-label="Remover feriado" onClick={() => setForm({ ...form, feriadosExtras: form.feriadosExtras.filter((_: any, j: number) => j !== i) })}><X size={13} /></button></span>
              ))}
            </div>
          </CardRecolhivel>

          <CardRecolhivel titulo={`Setores (${(form.setores || []).length})`} resumo={(form.setores || []).length ? (form.setores || []).join(" · ") : "Nenhum cadastrado."}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-end" }}>
              <div className="fld" style={{ flex: 1, minWidth: 220 }}>
                <span className="lbl">Novo setor</span>
                <input value={novoSetor} onChange={(e) => setNovoSetor(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); const n = limparNome(novoSetor); if (!n || (form.setores || []).some((s: string) => mesmoNome(s, n))) return; setForm({ ...form, setores: [...(form.setores || []), n] }); setNovoSetor(""); } }}
                  placeholder="Ex.: Produção, Administrativo, Vendas" />
              </div>
              <button className="btn ghost sm" onClick={() => { const n = limparNome(novoSetor); if (!n || (form.setores || []).some((s: string) => mesmoNome(s, n))) return; setForm({ ...form, setores: [...(form.setores || []), n] }); setNovoSetor(""); }}><Plus size={13} /> Incluir</button>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
              {(form.setores || []).map((s: string, i: number) => (
                <span key={`${s}-${i}`} className="fer-tag">{s}
                  <button className="mini-x" aria-label={`Remover setor ${s}`} onClick={() => setForm({ ...form, setores: form.setores.filter((_: string, j: number) => j !== i) })}><X size={13} /></button></span>
              ))}
            </div>
          </CardRecolhivel>

          <CardRecolhivel
            titulo={`Ocorrências desta empresa (${(form.ocorrencias || []).length})`}
            resumo={(form.ocorrencias || []).length
              ? (form.ocorrencias || []).map((o: OcorrenciaEmpresa) => o.nome).join(" · ")
              : "Só as da CLT. Crie aqui o que for específico desta empresa."}>
            <p className="lbl" style={{ textTransform: "none", letterSpacing: 0, marginBottom: 12 }}>
              As oito ocorrências da CLT valem para todas as empresas e não mudam. Aqui entram as
              desta empresa — o descanso obrigatório de um caminhoneiro, por exemplo.
              <strong> O efeito é obrigatório porque entra na apuração.</strong>
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-end" }}>
              <div className="fld" style={{ flex: 1, minWidth: 200 }}>
                <span className="lbl">Nome da ocorrência</span>
                <input value={novaOc.nome}
                  onChange={(e) => setNovaOc({ ...novaOc, nome: e.target.value })}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); incluirOcorrencia(); } }}
                  placeholder="Ex.: Descanso obrigatório" />
              </div>
              <div className="fld" style={{ minWidth: 190 }}>
                <span className="lbl">Efeito no cálculo</span>
                <select value={novaOc.efeito}
                  onChange={(e) => setNovaOc({ ...novaOc, efeito: e.target.value as "abona" | "desconta" })}>
                  <option value="abona">Abona o dia — não conta como devido</option>
                  <option value="desconta">Desconta o dia — vira falta</option>
                </select>
              </div>
              <button className="btn ghost sm" onClick={incluirOcorrencia}><Plus size={13} /> Incluir</button>
            </div>
            {erroOc && <p className="reason" style={{ marginTop: 8 }}>{erroOc}</p>}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
              {(form.ocorrencias || []).map((o: OcorrenciaEmpresa, i: number) => (
                <span key={`${o.nome}-${i}`} className="fer-tag" title={o.efeito === "abona" ? "Abona o dia" : "Desconta o dia"}>
                  <span className={`oc ${o.efeito === "desconta" ? "desconta" : ""}`} style={{ cursor: "inherit" }}><i /></span>
                  {o.nome}
                  <button className="mini-x" aria-label={`Remover ocorrência ${o.nome}`}
                    onClick={() => setForm({ ...form, ocorrencias: (form.ocorrencias || []).filter((_: OcorrenciaEmpresa, j: number) => j !== i) })}><X size={13} /></button>
                </span>
              ))}
            </div>
          </CardRecolhivel>
        </div>
      </DrawerLateral>

      <DrawerLateral
        open={!!funcForm}
        onOpenChange={(v) => { if (!v) setFuncForm(null); }}
        titulo={funcForm?.id ? "Editar funcionário" : "Novo funcionário"}
        descricao={funcForm ? (empresas.find((x: any) => x.id === funcForm.empresaId)?.nome || "") : ""}
        largura="md"
        rodape={funcForm ? (
          <div style={{ display: "flex", gap: 8, justifyContent: "space-between", width: "100%", flexWrap: "wrap" }}>
            <div>
              {funcForm.id && <button className="btn ghost sm" onClick={() => { setExtr({ empresaId: funcForm.empresaId, funcionarioId: funcForm.id }); setFuncForm(null); setView("extrato"); }}><History size={13} /> Ver extrato</button>}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn ghost" onClick={() => setFuncForm(null)}>Cancelar</button>
              {(canFuncEditar || canFuncCriar) && <button className="btn" onClick={() => {
                if (!limparNome(funcForm.nome)) return;
                const salVal = parseSalario(funcForm.salario);
                salvarFuncionario(funcForm.empresaId, { id: funcForm.id || uuid(), nome: limparNome(funcForm.nome), jSem: +funcForm.jSem || 0, jSex: +funcForm.jSex || 0, jSab: +funcForm.jSab || 0, tol: +funcForm.tol || 0, salario: salVal, status: normStatus(funcForm.status), admissao: funcForm.admissao || null, demissao: funcForm.demissao || null } as any);
                setFuncForm(null);
              }}><CheckCircle2 size={14} /> Salvar funcionário</button>}
            </div>
          </div>
        ) : null}
      >
        {funcForm && (() => {
          const emp = empresas.find((x: any) => x.id === funcForm.empresaId);
          const dif = emp && (+funcForm.jSem !== emp.jSem || +funcForm.jSex !== emp.jSex || +funcForm.jSab !== emp.jSab || +funcForm.tol !== emp.tol);
          return (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", gap: 12, alignItems: "center", padding: "4px 0 8px" }}>
                <div style={{ width: 44, height: 44, borderRadius: "50%", background: "linear-gradient(135deg, #F3E4B5, #C5A04C)", color: "#3a2c0e", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 15 }}>{iniciais(funcForm.nome || "?")}</div>
                <div>
                  <div style={{ fontWeight: 600, fontFamily: "'Fraunces', ui-serif, Georgia, serif" }}>{funcForm.nome || "Novo funcionário"}</div>
                  <div className="lbl" style={{ textTransform: "none", letterSpacing: 0 }}>{emp?.nome}</div>
                </div>
              </div>

              <CardRecolhivel titulo="Dados" defaultOpen resumo={`${funcForm.nome || "—"} · ${ROTULO_STATUS[normStatus(funcForm.status)]}`}>
                <div className="fld"><span className="lbl">Nome</span><input value={funcForm.nome} onChange={(ev) => setFuncForm({ ...funcForm, nome: ev.target.value })} placeholder="Nome completo" /></div>
                <div className="grid g3" style={{ marginTop: 10 }}>
                  {/*
                    * Situação em vez de excluir.
                    *
                    * Excluir quem saiu arranca a pessoa das fichas antigas, que
                    * são documento. Inativo some das listas de trabalho e
                    * continua no histórico.
                    */}
                  <div className="fld"><span className="lbl">Situação</span>
                    <select data-testid="func-status" value={normStatus(funcForm.status)}
                      onChange={(ev) => setFuncForm({ ...funcForm, status: ev.target.value as StatusFuncionario })}>
                      <option value="ativo">Ativo</option>
                      <option value="temporario">Temporário</option>
                      <option value="inativo">Inativo — some dos seletores</option>
                    </select>
                  </div>
                  <div className="fld"><span className="lbl">Admissão</span>
                    <input type="date" data-testid="func-admissao" value={funcForm.admissao || ""}
                      onChange={(ev) => setFuncForm({ ...funcForm, admissao: ev.target.value || null })} /></div>
                  <div className="fld"><span className="lbl">Demissão</span>
                    <input type="date" data-testid="func-demissao" value={funcForm.demissao || ""}
                      onChange={(ev) => setFuncForm({ ...funcForm, demissao: ev.target.value || null })} /></div>
                </div>
                {normStatus(funcForm.status) === "inativo" && (
                  <p className="lbl" style={{ marginTop: 8, textTransform: "none", letterSpacing: 0 }}>
                    Não aparecerá ao criar fichas novas. As fichas já lançadas continuam intactas.
                  </p>
                )}
              </CardRecolhivel>

              <CardRecolhivel titulo="Jornada individual" defaultOpen={dif} resumo={`${funcForm.jSem}h seg–qui · ${funcForm.jSex}h sex · ${funcForm.jSab}h sáb · tol ${funcForm.tol}min${dif ? " · difere do padrão" : ""}`}>
                {dif && (
                  <p style={{ background: "rgba(197,160,76,0.12)", border: "1px solid rgba(197,160,76,0.3)", color: "#7A5E22", padding: "8px 10px", borderRadius: 6, fontSize: 12, marginBottom: 10 }}>
                    <AlertTriangle size={12} style={{ display: "inline", marginRight: 4 }} /> Difere do padrão da empresa ({emp?.jSem}/{emp?.jSex}/{emp?.jSab}h · tol {emp?.tol}min).
                  </p>
                )}
                <div className="grid g4">
                  {[["jSem", "Seg–qui (h)"], ["jSex", "Sexta (h)"], ["jSab", "Sábado (h)"], ["tol", "Tolerância (min)"]].map(([k, n]: any) => (
                    <div className="fld" key={k}><span className="lbl">{n}</span>
                      <input className="mono" type="number" step={k === "tol" ? 1 : 0.5} value={funcForm[k]} onChange={(ev) => setFuncForm({ ...funcForm, [k]: ev.target.value })} /></div>
                  ))}
                </div>
              </CardRecolhivel>

              <CardRecolhivel titulo="Remuneração" defaultOpen resumo={funcForm.salario ? `Salário ${brl(parseSalario(funcForm.salario))}` : "Sem salário cadastrado"}>
                <div className="fld"><span className="lbl">Salário (R$)</span>
                  <input className="mono" type="text" inputMode="decimal" value={funcForm.salario ?? ""} onChange={(ev) => setFuncForm({ ...funcForm, salario: ev.target.value })} placeholder="0,00" />
                </div>
                <p className="lbl" style={{ textTransform: "none", letterSpacing: 0, marginTop: 8 }}>Usado no salário-dia (÷30) e no valor-minuto das horas extras (÷220÷60).</p>
              </CardRecolhivel>
            </div>
          );
        })()}
      </DrawerLateral>

      {excluirEmp && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: 20 }} onClick={() => setExcluirEmp(null)}>
          <div className="card" style={{ maxWidth: 460, width: "100%", margin: 0 }} onClick={(ev) => ev.stopPropagation()}>
            <h2 style={{ margin: 0, display: "flex", gap: 8, alignItems: "center" }}><AlertTriangle size={18} color="#b23a3a" /> Excluir empresa</h2>
            <p style={{ marginTop: 10 }}>Esta ação remove <strong>{excluirEmp.nome}</strong> e todos os {(excluirEmp.funcionarios || []).length} funcionário(s) desta gaveta. Não é possível desfazer.</p>
            <p className="lbl" style={{ textTransform: "none", letterSpacing: 0, marginTop: 12 }}>Para confirmar, digite o nome exato da empresa:</p>
            <input value={excluirEmpTxt} onChange={(e) => setExcluirEmpTxt(e.target.value)} placeholder={excluirEmp.nome} style={{ marginTop: 6 }} autoFocus />
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 16 }}>
              <button className="btn ghost" onClick={() => setExcluirEmp(null)}>Cancelar</button>
              <button
                className="btn"
                disabled={excluirEmpTxt.trim() !== excluirEmp.nome}
                style={{ background: excluirEmpTxt.trim() === excluirEmp.nome ? "#b23a3a" : undefined, opacity: excluirEmpTxt.trim() === excluirEmp.nome ? 1 : 0.5 }}
                onClick={() => { salvarEmpresas(empresas.filter((x: any) => x.id !== excluirEmp.id)); setExcluirEmp(null); setExcluirEmpTxt(""); }}
              ><Trash2 size={13} /> Excluir definitivamente</button>
            </div>
          </div>
        </div>
      )}
    </>);
  };


  /* ---------- LANÇAR ---------- */
  const abrirAvulsa = () => setAvulsa({ mes: new Date().getMonth() === 0 ? 12 : new Date().getMonth(), ano: new Date().getMonth() === 0 ? new Date().getFullYear() - 1 : new Date().getFullYear(), fotos: [], lendo: false, erro: "", out: null });
  const renderAvulsa = () => {
    const av = avulsa;
    if (!av) return null;
      const totalAvulsa = (() => {
        if (!av?.out?.dias) return 0;
        let tot = 0;
        Object.values(av.out.dias).forEach((v: any) => {
          (["m", "t", "e"] as const).forEach((k) => {
            const a = parseTime(v?.[k]?.[0]), b = parseTime(v?.[k]?.[1]);
            if (a != null && b != null) tot += (b >= a ? b - a : b + 1440 - a);
          });
        });
        return tot;
      })();
      const lerAvulsa = async () => {
        setAvulsa((s: any) => ({ ...s, lendo: true, erro: "", out: null }));
        try {
          const resp: any = await lerCartaoIA(av.fotos, av.mes, av.ano);
          setAvulsa((s: any) => ({ ...s, lendo: false, out: resp.dados }));
        } catch (e: any) {
          setAvulsa((s: any) => ({ ...s, lendo: false, erro: e.message || String(e) }));
        }
      };
    return (
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <h2>Leitura avulsa — sem registro</h2>
            <button className="btn ghost sm" onClick={() => setAvulsa(null)}><X size={13} /> Fechar</button>
          </div>
          <p className="lbl" style={{ marginTop: 4, textTransform: "none", letterSpacing: 0 }}>Só para conferir o cartão: nada é gravado em fichas, empresas ou arquivos. Aceita fotos (JPG/PNG) e PDF.</p>
          <div className="grid g4" style={{ marginTop: 12 }}>
            <div className="fld"><span className="lbl">Mês</span>
              <select value={av.mes} onChange={(e) => setAvulsa({ ...av, mes: +e.target.value })}>{MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></div>
            <div className="fld"><span className="lbl">Ano</span>
              <select value={av.ano} onChange={(e) => setAvulsa({ ...av, ano: +e.target.value })}>{[av.ano - 2, av.ano - 1, av.ano, av.ano + 1].filter((v, i, a) => a.indexOf(v) === i).map((a) => <option key={a}>{a}</option>)}</select></div>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginTop: 12 }}>
            <label className="btn ghost" style={{ cursor: "pointer" }}>
              <Camera size={14} /> Adicionar foto(s) ou PDF
              <input type="file" accept="image/*,application/pdf,.pdf" multiple hidden onChange={async (ev: any) => {
                const files = Array.from(ev.target.files as FileList);
                ev.target.value = "";
                try { const arr = await arquivosParaFotos(files, 6 - av.fotos.length); setAvulsa((s: any) => ({ ...s, erro: "", fotos: [...s.fotos, ...arr] })); }
                catch (e: any) { setAvulsa((s: any) => ({ ...s, erro: e.message })); }
              }} />
            </label>
            {av.fotos.map((ft: any, i: number) => (
              <span key={i} style={{ position: "relative" }}>
                <img className="thumb" src={ft.dataUrl} alt={`Página ${i + 1}`} />
                <button className="mini-x" style={{ position: "absolute", top: 2, right: 2, background: "var(--surface)" }} aria-label="Remover" onClick={() => setAvulsa({ ...av, fotos: av.fotos.filter((_: any, j: number) => j !== i) })}><X size={13} /></button>
              </span>
            ))}
            <button className="btn" disabled={!av.fotos.length || av.lendo} onClick={lerAvulsa}>
              {av.lendo ? <><Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> Lendo cartão…</> : <>Ler cartão com IA</>}
            </button>
          </div>
          {av.erro && <div className="banner" style={{ marginTop: 12 }}><AlertTriangle size={16} color="var(--red)" /><div><strong>Leitura falhou.</strong> {av.erro}</div></div>}
          {av.out && (
            <div style={{ marginTop: 16 }}>
              <p className="lbl" style={{ textTransform: "none", letterSpacing: 0 }}>
                {av.out.funcionario ? <>Funcionário lido: <strong>{av.out.funcionario}</strong> · </> : null}
                {Object.keys(av.out.dias || {}).length} dia(s) com marcação · total trabalhado <span className="mono">{fmtHM(totalAvulsa)}</span>
              </p>
              {(av.out.obs || []).length > 0 && <div className="banner"><AlertTriangle size={16} color="var(--red)" /><div><strong>Observações da leitura:</strong><br />{av.out.obs.map((o: string, i: number) => <span key={i}>• {o}<br /></span>)}</div></div>}
              <div className="tblwrap" style={{ maxHeight: "none" }}>
                <table className="ledger">
                  <thead><tr><th>Dia</th><th>Manhã</th><th>Tarde</th><th>Extra</th><th>Observações</th></tr></thead>
                  <tbody>
                    {Object.keys(av.out.dias || {}).map(Number).sort((a, b) => a - b).map((d) => {
                      const v: any = av.out.dias[d] || av.out.dias[String(d)] || {};
                      const par = (p: any) => (p?.[0] || p?.[1]) ? `${p?.[0] || "—"} → ${p?.[1] || "—"}` : "—";
                      return (<tr key={d}>
                        <td className="mono">{pad2(d)}/{pad2(av.mes)}</td>
                        <td className="mono">{par(v.m)}</td>
                        <td className="mono">{par(v.t)}</td>
                        <td className="mono">{par(v.e)}</td>
                        <td>{(v.inc || []).join(" · ")}</td>
                      </tr>);
                    })}
                  </tbody>
                </table>
              </div>
              <p className="lbl" style={{ marginTop: 10, textTransform: "none", letterSpacing: 0 }}>Leitura não registrada — para apurar horas, extras e fechar o mês, crie uma ficha.</p>
            </div>
          )}
        </div>
    );
  };


  const renderLancar = () => {
    if (!draft) {
      return (<>
      <div className="card">
        <h2>Nova ficha de ponto</h2>
        <p style={{ color: "var(--ink-soft)", margin: "6px 0 0" }}>Fluxo: identificar → <strong>confirmar jornada</strong> (obrigatório em toda ficha nova) → foto do cartão → leitura por IA → conferência humana → fechar e exportar.</p>
        <hr className="hr" />
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {!empresas.length
            ? <div className="empty"><Building2 size={22} /><p>Cadastre a primeira empresa cliente para começar.</p><button className="btn" onClick={() => setView("empresas")}>Ir para o cadastro</button></div>
            : <button className="btn" onClick={() => { setDraft(novaFicha(empresas[0])); setFotos([]); setErroIA(""); setFechadaAgora(false); }}><Plus size={14} /> Criar ficha</button>}
          {!avulsa && <button className="btn ghost" onClick={abrirAvulsa}><Wand2 size={14} /> Leitura avulsa (sem registro)</button>}
        </div>
      </div>
      {renderAvulsa()}
      {renderFechamento()}
      </>);
    }


    const f = draft, emp = empresaDo(f);
    const fu = (emp?.funcionarios || []).find((x: any) => x.id === f.funcionarioId);
    const fer = holidaysFor(f.mes, f.ano, emp);
    const nDias = diasNoMes(f.mes, f.ano);
    const temLeitura = Object.keys(f.dias).length > 0 || !!f.manual;
    const fechada = f.status === "fechada";
    const abrirRapido = () => {
      const h = fu?.horarios;
      setRapido({
        m1: h?.m?.[0] || "08:00", m2: h?.m?.[1] || "12:00",
        t1: h?.t?.[0] || "14:00", t2: h?.t?.[1] || "18:00",
        s1: h?.sab?.[0] || (f.jornada.sab > 0 ? "08:00" : ""), s2: h?.sab?.[1] || (f.jornada.sab > 0 ? "12:00" : ""),
        d1: h?.df?.[0] || h?.sab?.[0] || "08:00", d2: h?.df?.[1] || h?.sab?.[1] || "12:00",
        dom: !!h?.dom, fer: !!h?.fer,
        salvar: true
      });
    };
    const parOk = (a: any, b: any) => parseTime(a) !== null && parseTime(b) !== null;
    const rapidoValido = rapido && (parOk(rapido.m1, rapido.m2) || parOk(rapido.t1, rapido.t2) || ((rapido.dom || rapido.fer) && parOk(rapido.d1, rapido.d2)));
    const aplicarRapido = () => {
      const g = rapido;
      const mOk = parOk(g.m1, g.m2), tOk = parOk(g.t1, g.t2), sOk = parOk(g.s1, g.s2), dOk = parOk(g.d1, g.d2);
      const semanaM = mOk ? [normTime(g.m1), normTime(g.m2)] : ["", ""];
      const semanaT = tOk ? [normTime(g.t1), normTime(g.t2)] : ["", ""];
      const sab = sOk ? [normTime(g.s1), normTime(g.s2)] : ["", ""];
      const df = dOk ? [normTime(g.d1), normTime(g.d2)] : ["", ""];
      let n = 0, nDF = 0;
      const dias = { ...f.dias };
      for (let d = 1; d <= nDias; d++) {
        const wd = new Date(f.ano, f.mes - 1, d).getDay();
        const atual = dias[d];
        const vazio = !atual || (!atual.oc && ["m", "t", "e"].every((k) => !(atual[k]?.[0]) && !(atual[k]?.[1])));
        if (!vazio) continue;
        if (fer[d]) {
          if (!(g.fer && dOk)) continue;
          dias[d] = { m: [...df], t: ["", ""], e: ["", ""], oc: "", inc: [], ok: false };
          n++; nDF++;
        } else if (wd === 0) {
          if (!(g.dom && dOk)) continue;
          dias[d] = { m: [...df], t: ["", ""], e: ["", ""], oc: "", inc: [], ok: false };
          n++; nDF++;
        } else if (wd === 6) {
          if (!(f.jornada.sab > 0) || !sOk) continue;
          dias[d] = { m: [...sab], t: ["", ""], e: ["", ""], oc: "", inc: [], ok: false };
          n++;
        } else {
          if (!mOk && !tOk) continue;
          dias[d] = { m: [...semanaM], t: [...semanaT], e: ["", ""], oc: "", inc: [], ok: false };
          n++;
        }
      }
      if (g.salvar && f.funcionarioId && (emp?.funcionarios || []).some((x: any) => x.id === f.funcionarioId)) {
        salvarEmpresas(empresas.map((e2: any) => e2.id !== f.empresaId ? e2 : ({
          ...e2,
          funcionarios: e2.funcionarios.map((x: any) => x.id === f.funcionarioId ? { ...x, horarios: { m: semanaM, t: semanaT, sab, df, dom: !!g.dom, fer: !!g.fer } } : x)
        })));
      }
      setDraft({ ...f, manual: true, dias });
      setRapido(null);
      setMsgRapido(`Preenchi ${n} dia(s) com o horário padrão — só os que estavam vazios${nDF > 0 ? `, incluindo ${nDF} domingo(s)/feriado(s) como extra` : " (domingos e feriados ficaram de fora)"}.`);
    };
    const aplicarOcorrencia = () => {
      const g = ocorLote;
      const de = Math.max(1, Math.min(nDias, +g.de || 1));
      const ate = Math.max(de, Math.min(nDias, +g.ate || de));
      const executar = () => {
        const dias = { ...f.dias };
        let n = 0;
        for (let d = de; d <= ate; d++) {
          if (fer[d]) continue;
          dias[d] = { m: ["", ""], t: ["", ""], e: ["", ""], oc: g.oc, inc: [], ok: false };
          n++;
        }
        setDraft({ ...f, manual: true, dias });
        setOcorLote(null);
        setMsgRapido(`Marquei ${g.oc} do dia ${pad2(de)} ao dia ${pad2(ate)} — ${n} dia(s); feriados do período continuam como feriado.`);
      };
      const comDados: number[] = [];
      for (let d = de; d <= ate; d++) {
        const a = f.dias[d];
        if (a && (a.oc || ["m", "t", "e"].some((k) => a[k]?.[0] || a[k]?.[1]))) comDados.push(d);
      }
      if (comDados.length) pedirConfirmacao(`${comDados.length} dia(s) do período (${comDados.slice(0, 10).join(", ")}${comDados.length > 10 ? "…" : ""}) já tem marcações ou ocorrência — serão substituídas por ${g.oc}. Continuar?`, executar);
      else executar();
    };

    let tw = 0, tp = 0, ex = 0, fa = 0, nt = 0, ex50 = 0, ex100 = 0, diasTrab = 0;
    const pend: number[] = []; const vazios: number[] = [];
    for (let d = 1; d <= nDias; d++) {
      const wd = new Date(f.ano, f.mes - 1, d).getDay();
      const dia = f.dias[d] || {};
      const feriado = !!fer[d];
      const c = calcDia(dia, wd, feriado, f.jornada, f.jornada.tol, !!f.diarias, emp?.ocorrencias);
      tw += c.worked; tp += c.prev; nt += c.noturno;
      if (c.worked > 0) diasTrab++;
      if (c.saldo > 0) { ex += c.saldo; if (wd === 0 || feriado) ex100 += c.saldo; else ex50 += c.saldo; }
      if (c.saldo < 0) fa += -c.saldo;
      if (((dia.inc?.length || 0) > 0 || c.incompleto || c.suspeito) && !dia.ok) pend.push(d);
      if (c.prev > 0 && c.worked === 0 && !dia.oc) vazios.push(d);
    }
    const liq = tw - tp;
    const passo = fechada ? 5 : !f.funcionarioId ? 1 : !f.jornada.confirmada ? 2 : !temLeitura ? 3 : 4;
    const etapaAuto: "id" | "jor" | "foto" | null = passo === 1 ? "id" : passo === 2 ? "jor" : passo === 3 ? "foto" : null;
    const etapa = etapaAberta ?? etapaAuto;
    const abrirEtapa = (v: "id" | "jor" | "foto" | null) => setEtapaAberta(v);
    const resumoIdent = [emp?.nome, f.funcionario || "sem funcionário", `${MESES[f.mes - 1]}/${f.ano}`, f.setor ? `setor ${f.setor}` : null].filter(Boolean).join(" · ");
    const resumoJornada = `Seg–qui ${f.jornada.sem}h · Sex ${f.jornada.sex}h · Sáb ${f.jornada.sab}h · tol ${f.jornada.tol}min${f.diarias ? " · cartão incompleto" : ""}`;
    const resumoFoto = temLeitura ? `${fotos.length || 0} foto(s) · leitura concluída${f.obs?.length ? ` · ${f.obs.length} observação(ões)` : ""}` : `${fotos.length || 0} foto(s) selecionada(s)`;

    return (<>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 18, flexWrap: "wrap", gap: 10 }}>
        {/* Grava antes de sair: o tempo de espera não pode custar o que foi digitado. */}
        <button className="btn ghost sm" onClick={() => { gravarRascunhoAgora(); setDraft(null); setFotos([]); }}><ChevronLeft size={14} /> Fichas / nova</button>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <EstadoRascunhoTag />
          {!avulsa && <button className="btn ghost sm" onClick={abrirAvulsa}><Wand2 size={14} /> Leitura avulsa</button>}
          {fechada ? <span className="stamp green">Ponto fechado</span> : pend.length > 0 && temLeitura ? <span className="stamp">Aguardando conferência</span> : null}
        </div>

      </div>
      {renderAvulsa()}
      <div className="steps" role="list">
        {["Identificação", "Jornada", "Foto + IA", "Conferência", "Fechado"].map((s, i) => (
          <div key={s} role="listitem" className={`step ${passo === i + 1 ? "on" : passo > i + 1 ? "done" : ""}`}><span className="stepn">{i + 1}</span>{s}</div>
        ))}
      </div>

      {etapa !== "id" && passo > 1 ? (
        <PassoResumo label="Identificação" valor={resumoIdent} onEditar={fechada ? undefined : () => abrirEtapa("id")} />
      ) : (
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <h2>Identificação</h2>
          {passo > 1 && !fechada && <button className="btn ghost sm" onClick={() => abrirEtapa(null)}>Recolher</button>}
        </div>
        <div className="grid g4" style={{ marginTop: 12 }}>
          <div className="fld"><span className="lbl">Empresa</span>
            <select disabled={fechada} value={f.empresaId} onChange={(e) => { const ne = empresas.find((x: any) => x.id === e.target.value); const nfu = ativos(ne.funcionarios)[0]; setDraft({ ...f, empresaId: ne.id, funcionarioId: nfu?.id || "", funcionario: nfu?.nome || "", jornada: { sem: nfu?.jSem ?? ne.jSem, sex: nfu?.jSex ?? ne.jSex, sab: nfu?.jSab ?? ne.jSab, tol: nfu?.tol ?? ne.tol, confirmada: false } }); }}>
              {empresas.map((e: any) => <option key={e.id} value={e.id}>{e.nome}</option>)}
            </select></div>
          <div className="fld"><span className="lbl">Funcionário</span>
            {/*
              * A lista esconde inativo, mas quem JÁ está na ficha continua
              * aparecendo — inclusive desligado. Sumir com ele aqui apagaria o
              * vínculo de uma ficha histórica legítima.
              */}
            {ativos(emp?.funcionarios).length || f.funcionarioId
              ? <select disabled={fechada} value={f.funcionarioId} onChange={(e) => { const nfu = emp.funcionarios.find((x: any) => x.id === e.target.value); if (!nfu) return; setDraft({ ...f, funcionarioId: nfu.id, funcionario: nfu.nome, jornada: { sem: nfu.jSem, sex: nfu.jSex, sab: nfu.jSab, tol: nfu.tol, confirmada: false } }); }}>
                  {!ativos(emp?.funcionarios).some((x: any) => x.id === f.funcionarioId) && <option value={f.funcionarioId}>{f.funcionario || "— selecione —"}{f.funcionario ? " (fora do gaveteiro)" : ""}</option>}
                  {ativos(emp?.funcionarios).map((nfu: any) => <option key={nfu.id} value={nfu.id}>{nfu.nome}{normStatus(nfu.status) === "temporario" ? " (temporário)" : ""}</option>)}
                </select>
              : <button className="btn ghost sm" style={{ justifyContent: "center" }} onClick={() => { setGaveta(f.empresaId); setView("empresas"); }}><Users size={13} /> Cadastrar no gaveteiro</button>}
          </div>
          <div className="fld"><span className="lbl">Mês</span><select disabled={fechada} value={f.mes} onChange={(e) => setDraft({ ...f, mes: +e.target.value })}>{MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></div>
          <div className="fld"><span className="lbl">Ano</span><select disabled={fechada} value={f.ano} onChange={(e) => setDraft({ ...f, ano: +e.target.value })}>{[f.ano - 2, f.ano - 1, f.ano, f.ano + 1].filter((v, i, a) => a.indexOf(v) === i).map((a) => <option key={a}>{a}</option>)}</select></div>
        </div>
        <div className="grid g2" style={{ marginTop: 12 }}>
          <div className="fld"><span className="lbl">Setor (fica gravado na ficha)</span>
            {(emp?.setores || []).length ? (
              <select disabled={fechada} value={f.setor || ""} onChange={(e) => setDraft({ ...f, setor: e.target.value })}>
                <option value="">— sem setor —</option>
                {!(emp?.setores || []).includes(f.setor) && f.setor ? <option value={f.setor}>{f.setor} (fora do cadastro)</option> : null}
                {(emp?.setores || []).map((s: string) => <option key={s} value={s}>{s}</option>)}
              </select>
            ) : (
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <input disabled={fechada} value={f.setor || ""} onChange={(e) => setDraft({ ...f, setor: e.target.value })} placeholder="Cadastre setores na empresa ou digite aqui" />
                <button className="btn ghost sm" onClick={() => { setEditEmp(emp); setView("empresas"); }} title="Cadastrar setores desta empresa"><Pencil size={13} /></button>
              </div>
            )}
          </div>
        </div>
      </div>
      )}


      {etapa !== "jor" && passo > 2 ? (
        <PassoResumo label="Jornada" valor={resumoJornada} onEditar={fechada ? undefined : () => abrirEtapa("jor")} />
      ) : (
      <div className="card" style={{ borderColor: f.jornada.confirmada ? "var(--green)" : "var(--red)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <h2>Carga horária desta ficha</h2>
          {f.jornada.confirmada ? <span className="chip grn"><Lock size={10} style={{ verticalAlign: -1 }} /> confirmada</span> : <span className="chip red">confirmação obrigatória</span>}
        </div>
        <p className="lbl" style={{ marginTop: 4 }}>Carga individual do funcionário pré-carregada — confirme ou ajuste para esta ficha</p>
        <div className="grid g4" style={{ marginTop: 12 }}>
          {[["sem", "Seg–qui (h)"], ["sex", "Sexta (h)"], ["sab", "Sábado (h)"], ["tol", "Tolerância (min)"]].map(([k, n]: any) => (
            <div className="fld" key={k}><span className="lbl">{n}</span>
              <input className="mono" type="number" step={k === "tol" ? 1 : 0.5} disabled={f.jornada.confirmada || fechada}
                value={f.jornada[k]} onChange={(e) => setDraft({ ...f, jornada: { ...f.jornada, [k]: +e.target.value || 0 } })} /></div>
          ))}
        </div>
        <div style={{ marginTop: 14, display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
          {!f.jornada.confirmada
            ? <>
                <button className="btn red" disabled={!f.funcionarioId} title={!f.funcionarioId ? "Selecione o funcionário primeiro" : ""}
                  onClick={() => {
                    if (salvarNoCadastro && f.funcionarioId && (emp?.funcionarios || []).some((x: any) => x.id === f.funcionarioId)) {
                      // Só atualiza a jornada; salário fica fora do payload de sincronização.
                      salvarFuncionario(f.empresaId, { id: f.funcionarioId, nome: f.funcionario, jSem: f.jornada.sem, jSex: f.jornada.sex, jSab: f.jornada.sab, tol: f.jornada.tol });
                    }
                    setDraft({ ...f, jornada: { ...f.jornada, confirmada: true } });
                  }}><CheckCircle2 size={14} /> Confirmar jornada desta ficha</button>
                <label style={{ display: "flex", gap: 7, alignItems: "center", cursor: "pointer", fontSize: 13 }}>
                  <input type="checkbox" checked={salvarNoCadastro} onChange={(e) => setSalvarNoCadastro(e.target.checked)} />
                  Atualizar a carga individual deste funcionário no gaveteiro
                </label>
              </>
            : !fechada && <button className="btn ghost sm" onClick={() => setDraft({ ...f, jornada: { ...f.jornada, confirmada: false } })}><Pencil size={13} /> Editar (exige reconfirmar)</button>}
        </div>
        <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px dashed var(--line)", display: "flex", gap: 10, alignItems: "flex-start", flexWrap: "wrap" }}>
          <label style={{ display: "flex", gap: 8, alignItems: "flex-start", cursor: fechada ? "default" : "pointer", fontSize: 13, maxWidth: 640 }}>
            <input type="checkbox" disabled={fechada} checked={!!f.diarias} onChange={(e) => setDraft({ ...f, diarias: e.target.checked })} style={{ marginTop: 3 }} />
            <span>
              <strong>Cartão incompleto</strong> — não contar dias em branco como falta.
              <div className="lbl" style={{ textTransform: "none", letterSpacing: 0, marginTop: 2 }}>
                Ideal para cartões com dias sem marcação / diaristas. Dias com marcação continuam contando (extras, noturno etc.). Também habilita gerar recibo por diária a partir da ficha.
              </div>
            </span>
          </label>
        </div>
      </div>
      )}


      {f.jornada.confirmada && !fechada && (
        etapa !== "foto" && passo > 3 ? (
          <PassoResumo label="Foto do cartão" valor={resumoFoto} onEditar={() => abrirEtapa("foto")} />
        ) : (
        <div className="card">
          <h2>Foto do cartão</h2>
          <p className="lbl" style={{ marginTop: 4 }}>Fotos (JPG/PNG) ou PDF · frente e verso (1ª/2ª quinzena) · até 6 páginas · a IA lê 5 vezes e concilia por maioria — divergências, rasuras e dias riscados caem na conferência</p>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginTop: 12 }}>
            <label className="btn ghost" style={{ cursor: "pointer" }}>
              <Camera size={14} /> Adicionar foto(s) ou PDF
              <input type="file" accept="image/*,application/pdf,.pdf" multiple hidden onChange={async (ev: any) => {
                setErroIA("");
                try { const arr = await arquivosParaFotos(Array.from(ev.target.files as FileList), 6 - fotos.length); setFotos((p) => [...p, ...arr]); }
                catch (e: any) { setErroIA(e.message); }
                ev.target.value = "";
              }} />
            </label>
            {fotos.map((ft, i) => (
              <span key={i} style={{ position: "relative" }}>
                <img className="thumb" src={ft.dataUrl} alt={`Foto ${i + 1}`} onClick={() => setVerFotos(true)} />
                <button className="mini-x" style={{ position: "absolute", top: 2, right: 2, background: "var(--surface)" }} aria-label="Remover foto" onClick={() => setFotos(fotos.filter((_, j) => j !== i))}><X size={13} /></button>
              </span>
            ))}
            <button className="btn" disabled={!fotos.length || lendo} onClick={executarLeitura}>
              {lendo ? <><Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> Lendo cartão…</> : <>Ler cartão com IA</>}
            </button>
            {!temLeitura && <button className="btn ghost sm" onClick={() => { setDraft({ ...f, manual: true }); abrirRapido(); }}><Wand2 size={13} /> Preencher manualmente (sem foto)</button>}
          </div>
          {erroIA && <div className="banner" style={{ marginTop: 12 }}><AlertTriangle size={16} color="var(--red)" /><div><strong>Leitura falhou.</strong> {erroIA}</div></div>}
        </div>
        )
      )}

      {f.jornada.confirmada && temLeitura && (
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <h2>Conferência — {MESES[f.mes - 1]}/{f.ano}</h2>
            <div style={{ display: "flex", gap: 8 }}>
              {fotos.length > 0 && <button className="btn ghost sm" onClick={() => setVerFotos(!verFotos)}><Camera size={13} /> {verFotos ? "Ocultar fotos" : "Ver fotos"}</button>}
              {!fechada && <button className="btn ghost sm" onClick={() => rapido ? setRapido(null) : abrirRapido()}><Wand2 size={13} /> Preenchimento rápido</button>}
              {!fechada && <button className="btn ghost sm" onClick={() => setOcorLote(ocorLote ? null : { oc: "FÉRIAS", de: 1, ate: nDias })}><CalendarX size={13} /> Ocorrência em lote</button>}
              {!fechada && <button className="btn ghost sm" onClick={() => pedirConfirmacao("Limpar todas as marcações lidas desta ficha?", () => setDraft((d: any) => ({ ...d, dias: {}, obs: [] })))}><RotateCcw size={13} /> Limpar</button>}
            </div>
          </div>
          {f.obs?.length > 0 && <div className="banner"><AlertTriangle size={16} color="var(--red)" /><div><strong>Observações da leitura:</strong><br />{f.obs.map((o: any, i: number) => <span key={i}>• {o}<br /></span>)}</div></div>}
          {pend.length > 0 && !fechada && (
            <div className="banner"><AlertTriangle size={16} color="var(--red)" />
              <div><strong>{pend.length} dia(s) exigem conferência humana antes de fechar o ponto:</strong> {pend.join(", ")}. Compare com a foto, corrija se preciso e marque ✓ Conferido em cada um.</div>
            </div>
          )}
          {msgRapido && <div className="banner grn"><CheckCircle2 size={16} color="var(--green)" /><div style={{ flex: 1 }}>{msgRapido}</div><button className="mini-x" aria-label="Fechar aviso" onClick={() => setMsgRapido("")}><X size={14} /></button></div>}
          {rapido && !fechada && (
            <div style={{ marginTop: 14, border: "1px solid var(--line)", borderRadius: "var(--rad-s)", background: "var(--surface2)", padding: "16px 18px" }}>
              <strong>Preenchimento rápido</strong>
              <p className="lbl" style={{ marginTop: 3 }}>Aplica o horário padrão nos dias vazios · domingos e feriados entram só se você marcar abaixo</p>
              <div className={`grid ${f.jornada.sab > 0 ? "g3" : "g2"}`} style={{ marginTop: 12 }}>
                <div className="fld"><span className="lbl">Manhã · entrada / saída</span>
                  <div style={{ display: "flex", gap: 6 }}>
                    <input className="tin" style={{ flex: 1, width: "auto" }} value={rapido.m1} onChange={(ev) => setRapido({ ...rapido, m1: digitarHora(ev.target.value) })} onBlur={(ev) => setRapido({ ...rapido, m1: normTime(ev.target.value) || ev.target.value })} placeholder="08:00" />
                    <input className="tin" style={{ flex: 1, width: "auto" }} value={rapido.m2} onChange={(ev) => setRapido({ ...rapido, m2: digitarHora(ev.target.value) })} onBlur={(ev) => setRapido({ ...rapido, m2: normTime(ev.target.value) || ev.target.value })} placeholder="12:00" />
                  </div></div>
                <div className="fld"><span className="lbl">Tarde · entrada / saída</span>
                  <div style={{ display: "flex", gap: 6 }}>
                    <input className="tin" style={{ flex: 1, width: "auto" }} value={rapido.t1} onChange={(ev) => setRapido({ ...rapido, t1: digitarHora(ev.target.value) })} onBlur={(ev) => setRapido({ ...rapido, t1: normTime(ev.target.value) || ev.target.value })} placeholder="14:00" />
                    <input className="tin" style={{ flex: 1, width: "auto" }} value={rapido.t2} onChange={(ev) => setRapido({ ...rapido, t2: digitarHora(ev.target.value) })} onBlur={(ev) => setRapido({ ...rapido, t2: normTime(ev.target.value) || ev.target.value })} placeholder="18:00" />
                  </div></div>
                {f.jornada.sab > 0 && (
                  <div className="fld"><span className="lbl">Sábado · entrada / saída</span>
                    <div style={{ display: "flex", gap: 6 }}>
                      <input className="tin" style={{ flex: 1, width: "auto" }} value={rapido.s1} onChange={(ev) => setRapido({ ...rapido, s1: digitarHora(ev.target.value) })} onBlur={(ev) => setRapido({ ...rapido, s1: normTime(ev.target.value) || ev.target.value })} placeholder="08:00" />
                      <input className="tin" style={{ flex: 1, width: "auto" }} value={rapido.s2} onChange={(ev) => setRapido({ ...rapido, s2: digitarHora(ev.target.value) })} onBlur={(ev) => setRapido({ ...rapido, s2: normTime(ev.target.value) || ev.target.value })} placeholder="12:00" />
                    </div></div>
                )}
              </div>
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px dashed var(--line)" }}>
                <div style={{ display: "flex", gap: 18, flexWrap: "wrap", alignItems: "center" }}>
                  <label style={{ display: "flex", gap: 7, alignItems: "center", cursor: "pointer", fontWeight: 600 }}>
                    <input type="checkbox" checked={rapido.dom} onChange={(ev) => setRapido({ ...rapido, dom: ev.target.checked })} /> Preencher domingos
                  </label>
                  <label style={{ display: "flex", gap: 7, alignItems: "center", cursor: "pointer", fontWeight: 600 }}>
                    <input type="checkbox" checked={rapido.fer} onChange={(ev) => setRapido({ ...rapido, fer: ev.target.checked })} /> Preencher feriados
                  </label>
                  <span className="lbl" style={{ textTransform: "none", letterSpacing: 0 }}>comércio / escala de revezamento</span>
                </div>
                {(rapido.dom || rapido.fer) && (
                  <div className="grid g2" style={{ marginTop: 10, alignItems: "end" }}>
                    <div className="fld"><span className="lbl">Domingo/Feriado · entrada / saída</span>
                      <div style={{ display: "flex", gap: 6 }}>
                        <input className="tin" style={{ flex: 1, width: "auto" }} value={rapido.d1} onChange={(ev) => setRapido({ ...rapido, d1: digitarHora(ev.target.value) })} onBlur={(ev) => setRapido({ ...rapido, d1: normTime(ev.target.value) || ev.target.value })} placeholder="08:00" />
                        <input className="tin" style={{ flex: 1, width: "auto" }} value={rapido.d2} onChange={(ev) => setRapido({ ...rapido, d2: digitarHora(ev.target.value) })} onBlur={(ev) => setRapido({ ...rapido, d2: normTime(ev.target.value) || ev.target.value })} placeholder="12:00" />
                      </div></div>
                    <span className="lbl" style={{ textTransform: "none", letterSpacing: 0 }}>As horas nesses dias contam como extra (jornada prevista 0). O percentual — dobro, 100% — é assunto da folha.</span>
                  </div>
                )}
              </div>
              <label style={{ display: "flex", gap: 8, alignItems: "center", cursor: "pointer", marginTop: 12, fontSize: 13.5 }}>
                <input type="checkbox" checked={rapido.salvar} onChange={(ev) => setRapido({ ...rapido, salvar: ev.target.checked })} />
                Salvar como horário padrão de {f.funcionario || "este funcionário"} no gaveteiro
              </label>
              <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
                <button className="btn" disabled={!rapidoValido} title={!rapidoValido ? "Preencha ao menos um par completo (entrada e saída)" : ""} onClick={aplicarRapido}><Wand2 size={14} /> Aplicar nos dias vazios</button>
                <button className="btn ghost" onClick={() => setRapido(null)}>Fechar</button>
              </div>
            </div>
          )}
          {ocorLote && !fechada && (
            <div style={{ marginTop: 14, border: "1px solid var(--line)", borderRadius: "var(--rad-s)", background: "var(--surface2)", padding: "16px 18px" }}>
              <strong>Ocorrência em lote</strong>
              <p className="lbl" style={{ marginTop: 3 }}>Marca férias, atestado ou afastamento num período inteiro · limpa as batidas dos dias marcados</p>
              <div className="grid g3" style={{ marginTop: 12, alignItems: "end" }}>
                <div className="fld"><span className="lbl">Ocorrência</span>
                  <select value={ocorLote.oc} onChange={(ev) => setOcorLote({ ...ocorLote, oc: ev.target.value })}>
                    {rubricas.map((r) => <option key={r.id} value={r.id}>{r.nome}</option>)}
                  </select></div>
                <div className="fld"><span className="lbl">Do dia</span><input className="tin" style={{ width: 90 }} type="number" min={1} max={nDias} value={ocorLote.de} onChange={(ev) => setOcorLote({ ...ocorLote, de: ev.target.value })} /></div>
                <div className="fld"><span className="lbl">Até o dia</span><input className="tin" style={{ width: 90 }} type="number" min={1} max={nDias} value={ocorLote.ate} onChange={(ev) => setOcorLote({ ...ocorLote, ate: ev.target.value })} /></div>
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
                <button className="btn" onClick={aplicarOcorrencia}><CalendarX size={14} /> Aplicar no período</button>
                <button className="btn ghost" onClick={() => setOcorLote(null)}>Fechar</button>
              </div>
            </div>
          )}
          {verFotos && <div className="fotos-view">{fotos.map((ft, i) => <img key={i} src={ft.dataUrl} alt={`Cartão ${i + 1}`} />)}</div>}

          <div className="tblwrap">
            <table className="ledger">
              <thead><tr>
                <th>Dia</th>
                <th colSpan={2}>Manhã E / S</th><th colSpan={2}>Tarde E / S</th><th colSpan={2}>Extra E / S</th>
                <th>Trab.</th><th>Prev.</th><th>Saldo</th><th>Conf.</th>
              </tr></thead>
              <tbody>
                {Array.from({ length: nDias }, (_, i) => i + 1).map((d) => {
                  const wd = new Date(f.ano, f.mes - 1, d).getDay();
                  const dia = f.dias[d] || { m: ["", ""], t: ["", ""], e: ["", ""], oc: "", inc: [], ok: false };
                  const c = calcDia(dia, wd, !!fer[d], f.jornada, f.jornada.tol, !!f.diarias, emp?.ocorrencias);
                  const isPend = ((dia.inc?.length || 0) > 0 || c.incompleto || c.suspeito);
                  const cls = fer[d] ? "hol" : wd === 0 ? "dom" : isPend && !dia.ok ? "inc" : isPend && dia.ok ? "okc" : "";
                  // Os avisos saíram da coluna de ocorrência, onde empilhavam blocos e
                  // faziam a altura da linha variar. Viram um único sinal na coluna Conf.
                  // Com o teto de 4 dígitos, a única forma de a célula ficar inválida é
                  // uma hora impossível (25:00, 08:70). Ela não parseia, a apuração a
                  // trata como vazia e o dia some sem dizer nada — daí o aviso.
                  const horasRuins = (["m", "t", "e"] as const)
                    .flatMap((k) => [0, 1].map((i) => dia[k]?.[i]))
                    .filter((v: any) => v && parseTime(v) === null);
                  const avisos = [
                    ...(dia.inc || []).map((m: any) => `IA: ${m}`),
                    ...(c.incompleto ? ["par incompleto — não soma"] : []),
                    ...(c.suspeito ? ["horário suspeito — confira"] : []),
                    ...(horasRuins.length ? [`hora inválida (${horasRuins.join(", ")}) — não é contada`] : []),
                  ];
                  const nota = c.virada && !c.suspeito ? "vira a meia-noite — saída no dia seguinte" : "";
                  return (
                    <tr key={d} className={cls}>
                      <td className="cel-dia">
                        <span className="d-num">{pad2(d)}</span>
                        <span className="d-sem">{SEM[wd]}</span>
                        {fer[d]
                          ? <span className="oc fer" title={`Feriado · ${fer[d]}`}><i />feriado</span>
                          : dia.oc
                            ? <span className={`oc ${ocorrenciaAbona(dia.oc, emp?.ocorrencias) ? "" : "desconta"}`} title={dia.oc}><i />{rotuloOcorrencia(dia.oc)}</span>
                            : null}
                        {nota && <span className="oc nota" title={nota}><i />vira o dia</span>}
                        {!fechada && !fer[d] && (
                          <span className="oc-anexo">
                            <button className="oc-add" aria-label={`Marcar ocorrência no dia ${pad2(d)}`}
                              aria-expanded={menuOc === d}
                              onClick={(ev) => { ev.stopPropagation(); setMenuOc(menuOc === d ? null : d); }}>
                              {dia.oc ? <Pencil size={11} /> : <Plus size={11} />}
                            </button>
                            {menuOc === d && (
                              <div className="menu-oc" onClick={(ev) => ev.stopPropagation()}>
                                {[
                                  { titulo: "Abona o dia", dica: "não conta como hora devida", itens: rubricas.filter((r) => r.efeito === "abona") },
                                  { titulo: "Desconta o dia", dica: "o dia continua devido", itens: rubricas.filter((r) => r.efeito === "desconta") },
                                ].filter((g) => g.itens.length > 0).map((g) => (
                                  <div key={g.titulo}>
                                    <div className="menu-oc-grupo">{g.titulo} · {g.dica}</div>
                                    {g.itens.map((r) => (
                                      <button key={r.id} className={`menu-oc-item ${r.efeito === "abona" ? "" : "desconta"}`}
                                        onClick={() => { setDia(d, { oc: r.id }); setMenuOc(null); }}>
                                        <i />{rotuloOcorrencia(r.id)}
                                      </button>
                                    ))}
                                  </div>
                                ))}

                                {(emp?.ocorrencias || []).length > 0 && (
                                  <div>
                                    <div className="menu-oc-grupo">Desta empresa</div>
                                    {(emp?.ocorrencias || []).map((o: OcorrenciaEmpresa) => (
                                      <button key={o.nome} className={`menu-oc-item ${o.efeito === "desconta" ? "desconta" : ""}`}
                                        title={o.efeito === "abona" ? "Abona o dia" : "Desconta o dia"}
                                        onClick={() => { setDia(d, { oc: o.nome }); setMenuOc(null); }}>
                                        <i />{o.nome}
                                      </button>
                                    ))}
                                  </div>
                                )}
                                <div className="menu-oc-sep" />
                                <button className="menu-oc-item limpar"
                                  onClick={() => { setDia(d, { oc: "" }); setMenuOc(null); }}>
                                  <i />Sem ocorrência
                                </button>
                              </div>
                            )}
                          </span>
                        )}
                      </td>
                      {["m", "t", "e"].map((k) => [0, 1].map((i) => (
                        <td key={k + i}>
                          <input className="tin" disabled={fechada} value={dia[k]?.[i] || ""} placeholder="—"
                            inputMode="numeric" autoComplete="off"
                            // A célula só aceita dígitos, e no máximo quatro. Com o select()
                            // do foco logo abaixo, o primeiro dígito digitado substitui o que
                            // estava lá — que é como se relança um horário errado.
                            onChange={(e) => setPar(d, k, i, digitarHora(e.target.value))}
                            onFocus={(e) => (e.target as HTMLInputElement).select()}
                            onKeyDown={(e: any) => { if (e.key === "Enter") { e.preventDefault(); const tins = Array.from(e.target.closest("table").querySelectorAll("input.tin:not(:disabled)")); const ix = tins.indexOf(e.target); if (ix > -1 && tins[ix + 1]) (tins[ix + 1] as HTMLInputElement).focus(); } }}
                            onBlur={(e) => setPar(d, k, i, normTime(e.target.value) || e.target.value.trim())} />
                        </td>
                      )))}
                      <td className="num">{c.worked ? fmtHM(c.worked) : "—"}</td>
                      <td className="num">{c.prev ? fmtHM(c.prev) : "0:00"}</td>
                      <td className={`num ${c.saldo > 0 ? "pos" : c.saldo < 0 ? "neg" : ""}`}>{fmtHM(c.saldo, true)}</td>
                      <td className="cel-conf">
                        {avisos.length > 0 && <span className="sinal" title={avisos.join(" · ")}>!</span>}
                        {isPend && !fechada && (
                          dia.ok
                            ? <span className="chip grn">✓ ok</span>
                            : <button className="btn red sm" onClick={() => setDia(d, { ok: true })}>✓ Conferido</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <hr className="hr" />
          <div className="grid g4">
            {[["Trabalhado", fmtHM(tw)], ["Previsto", fmtHM(tp)], ["Dias trabalhados", `${diasTrab} dia(s)`], ["Extras (bruto)", fmtHM(ex)], ["Extra 50%", fmtHM(ex50)], ["Extra 100%", fmtHM(ex100)], ["Noturnas (22h–5h)", fmtHM(nt)], ["Faltas (bruto)", fmtHM(fa)]].map(([n, v]: any) => (
              <div key={n}><span className="lbl">{n}</span><div className="hero-num" style={{ fontSize: 24, marginTop: 4 }}>{v}</div></div>
            ))}
          </div>
          <div style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
            <div><span className="lbl">Saldo final</span>
              <div className={`hero-num ${liq > 0 ? "pos" : liq < 0 ? "neg" : ""}`} style={{ fontSize: 34 }}>{fmtHM(liq, true)}</div>
              <span className="lbl">{liq > 0 ? "horas extras" : liq < 0 ? "horas faltantes" : "em dia"} · tolerância {f.jornada.tol} min/dia</span>
            </div>
            <div style={{ flex: 1 }} />
            {fechadaAgora && <span className="stamp green big"><CheckCircle2 size={13} /> Ponto fechado</span>}
            {!fechada
              ? <button className="btn green" disabled={pend.length > 0} title={pend.length ? "Confira os dias pendentes primeiro" : ""}
                  onClick={() => {
                    if (vazios.length > 0) {
                      const lista = vazios.length > 12 ? `${vazios.slice(0, 12).join(", ")} e mais ${vazios.length - 12}` : vazios.join(", ");
                      pedirConfirmacao(vazios.length === 1
                        ? `O dia ${lista} está sem nenhuma marcação e vai contar como FALTA na apuração. Fechar mesmo assim?`
                        : `Os dias ${lista} estão sem nenhuma marcação e vão contar como FALTA. Fechar mesmo assim?`, () => fecharPonto({ tw, tp, liq, ex, fa, nt, ex50, ex100, diasTrab }));
                    } else fecharPonto({ tw, tp, liq, ex, fa, nt, ex50, ex100, diasTrab });
                  }}><CheckCircle2 size={15} /> Fechar ponto</button>
              : <>
                  <button className="btn" onClick={() => exportXLSX(f)}><FileDown size={14} /> Exportar Excel</button>
                  <button className="btn ghost" onClick={() => { setDraft({ ...f, status: "rascunho", fechadaEm: null }); setFechadaAgora(false); }}>Reabrir</button>
                </>}
            <button className="btn" onClick={() => abrirReciboDaFicha(f, { ex50, ex100, diasTrab })} title="Abre a tela de Recibos preenchida (modo diária ou salário)"><Receipt size={14} /> Gerar recibo desta ficha</button>
          </div>
        </div>
      )}

      {f.jornada.confirmada && temLeitura && (
        <BarraSticky
          esquerda={<>
            <span><span className="lbl">Trab.</span> <strong className="mono">{fmtHM(tw)}</strong></span>
            <span><span className="lbl">Prev.</span> <strong className="mono">{fmtHM(tp)}</strong></span>
            <span><span className="lbl">Extra 50%</span> <strong className="mono">{fmtHM(ex50)}</strong></span>
            <span><span className="lbl">Extra 100%</span> <strong className="mono">{fmtHM(ex100)}</strong></span>
            <span><span className="lbl">Noturnas</span> <strong className="mono">{fmtHM(nt)}</strong></span>
            <span><span className="lbl">Saldo</span> <strong className={`mono ${liq > 0 ? "pos" : liq < 0 ? "neg" : ""}`}>{fmtHM(liq, true)}</strong></span>
          </>}
          direita={!fechada
            ? <button className="btn green" disabled={pend.length > 0} title={pend.length ? "Confira os dias pendentes primeiro" : ""}
                onClick={() => {
                  if (vazios.length > 0) {
                    const lista = vazios.length > 12 ? `${vazios.slice(0, 12).join(", ")} e mais ${vazios.length - 12}` : vazios.join(", ");
                    pedirConfirmacao(vazios.length === 1
                      ? `O dia ${lista} está sem nenhuma marcação e vai contar como FALTA na apuração. Fechar mesmo assim?`
                      : `Os dias ${lista} estão sem nenhuma marcação e vão contar como FALTA. Fechar mesmo assim?`, () => fecharPonto({ tw, tp, liq, ex, fa, nt, ex50, ex100, diasTrab }));
                  } else fecharPonto({ tw, tp, liq, ex, fa, nt, ex50, ex100, diasTrab });
                }}><CheckCircle2 size={15} /> Fechar ponto</button>
            : <button className="btn" onClick={() => exportXLSX(f)}><FileDown size={14} /> Exportar Excel</button>}
        />
      )}
    </>);
  };

  /* ---------- FICHAS ---------- */
  const renderFichas = () => {
    const norm = (t: any) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const q = norm(buscaFicha.trim());
    const base = q ? fichas.filter((fx: any) => {
      const emp = empresas.find((e: any) => e.id === fx.empresaId);
      return norm(fx.funcionario).includes(q) || norm(emp?.nome).includes(q) ||
        norm(`${MESES[fx.mes - 1]} ${fx.ano} ${pad2(fx.mes)}/${fx.ano}`).includes(q);
    }) : fichas;
    const porEmp: any = {};
    base.forEach((fx: any) => { (porEmp[fx.empresaId] = porEmp[fx.empresaId] || []).push(fx); });
    const ids = Object.keys(porEmp).sort((a, b) => (empresas.find((e: any) => e.id === a)?.nome || "zzz").localeCompare(empresas.find((e: any) => e.id === b)?.nome || "zzz"));
    return (
      <div className="card">
        <h2>Arquivo de fichas ({fichas.length})</h2>
        <p className="lbl" style={{ marginTop: 4 }}>Organizado por empresa → competência → funcionário</p>
        <div className="searchbar">
          <Search size={16} style={{ opacity: .5, flexShrink: 0 }} />
          <input value={buscaFicha} onChange={(e) => setBuscaFicha(e.target.value)} placeholder="Buscar por funcionário, empresa ou mês…" />
          {buscaFicha && <button className="mini-x" aria-label="Limpar busca" onClick={() => setBuscaFicha("")}><X size={14} /></button>}
        </div>
        {q && !ids.length && fichas.length > 0 && <div className="empty"><Search size={22} /><p>Nada encontrado para "{buscaFicha}".</p></div>}
        {!fichas.length && <div className="empty"><CalendarDays size={22} /><p>Nenhuma ficha ainda. As fichas fechadas entram aqui automaticamente.</p></div>}
        {ids.map((id) => {
          const emp = empresas.find((e: any) => e.id === id);
          const lista = porEmp[id];
          const aberto = q ? true : gavFicha === id;
          const porMes: any = {};
          lista.forEach((fx: any) => { const k = `${fx.ano}-${pad2(fx.mes)}`; (porMes[k] = porMes[k] || []).push(fx); });
          const chaves = Object.keys(porMes).sort().reverse();
          return (
            <div key={id} className="gav">
              <div className="gav-head" onClick={() => setGavFicha(aberto ? null : id)}>
                <div>
                  <strong>{emp?.nome || "Empresa removida"}</strong>
                  <div className="lbl" style={{ marginTop: 3 }}>{lista.length} ficha(s) · {chaves.length} competência(s)</div>
                </div>
                <ChevronDown size={16} style={{ transform: aberto ? "rotate(180deg)" : "none", transition: "transform .15s" }} />
              </div>
              {aberto && (
                <div className="gav-body">
                  {chaves.map((k) => {
                    const [a, m] = k.split("-");
                    return (
                      <div key={k} style={{ marginBottom: 16 }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, borderBottom: "1px solid var(--line)", paddingBottom: 5, marginBottom: 4 }}>
                          <span className="lbl">{MESES[+m - 1]} / {a} · {porMes[k].length} ficha(s)</span>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button className="btn ghost sm" title="Planilha única com totais" onClick={() => exportResumoMes(emp, porMes[k], +m, +a)}><FileSpreadsheet size={13} /> Resumo</button>
                            <button className="btn ghost sm" title="Excel detalhado" onClick={() => exportMes(emp, porMes[k], +m, +a)}><FileDown size={13} /> Detalhado</button>
                          </div>
                        </div>
                        {porMes[k].sort((x: any, y: any) => (x.funcionario || "").localeCompare(y.funcionario || "")).map((fx: any) => {
                          const t = totaisDe(fx);
                          return (
                            <div key={fx.id} className="func-row">
                              <div style={{ minWidth: 200 }}>
                                <strong>{fx.funcionario || "—"}</strong>
                                <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
                                  {fx.setor ? <span className="chip">setor: {fx.setor}</span> : null}
                                  <span className={`chip ${t.ex > 0 ? "grn" : ""}`}>extras {fmtHM(t.ex)}</span>
                                  {(t.nt || 0) > 0 && <span className="chip">noturnas {fmtHM(t.nt || 0)}</span>}
                                  <span className={`chip ${t.fa > 0 ? "red" : ""}`}>faltas {fmtHM(t.fa)}</span>
                                  <span className={`chip ${t.liq > 0 ? "grn" : t.liq < 0 ? "red" : ""}`}>saldo {fmtHM(t.liq, true)}</span>
                                </div>
                              </div>
                              <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                                <span className={`stamp ${fx.status === "fechada" ? "green" : ""}`} style={{ fontSize: 9, padding: "4px 8px" }}>{fx.status === "fechada" ? "Fechada" : "Rascunho"}</span>
                                <button className="btn ghost sm" title="Exportar Excel" onClick={() => exportXLSX(fx)}><FileDown size={13} /></button>
                                <button className="btn ghost sm" title="Abrir ficha" onClick={() => { setDraft(fx); setFotos([]); setFechadaAgora(false); setView("lancar"); }}><Pencil size={13} /></button>
                                {canFichaExcluir && <button className="btn ghost sm" title="Excluir" onClick={() => pedirConfirmacao(`Excluir a ficha de ${fx.funcionario || "?"} (${MESES[fx.mes - 1]}/${fx.ano})?`, () => salvarFichas(fichas.filter((x: any) => x.id !== fx.id)))}><Trash2 size={13} /></button>}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
        {fichas.length > 0 && <p className="lbl" style={{ marginTop: 12, textTransform: "none", letterSpacing: 0 }}>Obs.: as fotos do cartão não ficam salvas — só os dados apurados.</p>}
      </div>
    );
  };

  /* ---------- EXTRATO ---------- */
  const renderExtrato = () => {
    const empE = empresas.find((e: any) => e.id === extr.empresaId);
    const funcsE = empE?.funcionarios || [];
    const fuE = funcsE.find((x: any) => x.id === extr.funcionarioId);
    const nrm = (t: any) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const linhas = fuE ? fichas
      .filter((fx: any) => fx.empresaId === empE.id && (fx.funcionarioId === fuE.id || nrm(fx.funcionario) === nrm(fuE.nome)))
      .sort((a: any, b: any) => (a.ano - b.ano) || (a.mes - b.mes))
      .map((fx: any) => ({ fx, t: totaisDe(fx) })) : [];
    let acum = 0;
    const comAcum = linhas.map((l: any) => {
      const fech = l.fx.status === "fechada";
      if (fech) acum += l.t.liq;
      return { ...l, fech, ac: fech ? acum : null };
    });
    const exportExtrato = () => {
      const rows: any[] = [
        ["EXTRATO DE BANCO DE HORAS"],
        [`Empresa: ${empE.nome}  ·  Funcionário: ${fuE.nome}`],
        ["Rascunhos aparecem na lista mas não entram no acumulado"],
        [],
        ["Competência", "Status", "Setor", "Trabalhado", "Previsto", "Extras", "Noturnas", "Faltas", "Saldo do mês", "Acumulado"]
      ];
      comAcum.forEach(({ fx, t, fech, ac }: any) => rows.push([
        `${MESES[fx.mes - 1]}/${fx.ano}`, fech ? "Fechada" : "Rascunho",
        fx.setor || "—",
        fmtHM(t.tw), fmtHM(t.tp), fmtHM(t.ex), fmtHM(t.nt || 0), fmtHM(t.fa), fmtHM(t.liq, true), fech ? fmtHM(ac, true) : "—"
      ]));
      const ws = XLSX.utils.aoa_to_sheet(rows);
      ws["!cols"] = [{ wch: 16 }, { wch: 10 }, { wch: 18 }, ...Array(7).fill({ wch: 12 })];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Extrato");
      XLSX.writeFile(wb, `extrato_${fuE.nome.replace(/\s+/g, "_")}.xlsx`);
    };
    return (
      <div className="card">
        <h2>Banco de horas</h2>
        <p className="lbl" style={{ marginTop: 4 }}>Todas as competências do funcionário, com saldo acumulado correndo</p>
        <hr className="hr" />
        <div className="grid g2">
          <div className="fld"><span className="lbl">Empresa</span>
            <select value={extr.empresaId} onChange={(ev) => setExtr({ empresaId: ev.target.value, funcionarioId: "" })}>
              <option value="">— selecione —</option>
              {empresas.map((e: any) => <option key={e.id} value={e.id}>{e.nome}</option>)}
            </select></div>
          <div className="fld"><span className="lbl">Funcionário</span>
            <select value={extr.funcionarioId} onChange={(ev) => setExtr({ ...extr, funcionarioId: ev.target.value })} disabled={!empE}>
              <option value="">— selecione —</option>
              {funcsE.map((fu2: any) => <option key={fu2.id} value={fu2.id}>{fu2.nome}</option>)}
            </select></div>
        </div>
        {fuE && (comAcum.length ? (<>
          <hr className="hr" />
          <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
            <div><span className="lbl">Saldo acumulado (só fichas fechadas)</span>
              <div className={`hero-num ${acum > 0 ? "pos" : acum < 0 ? "neg" : ""}`} style={{ fontSize: 34, marginTop: 4 }}>{fmtHM(acum, true)}</div></div>
            <div style={{ flex: 1 }} />
            <button className="btn ghost" onClick={exportExtrato}><FileSpreadsheet size={14} /> Exportar extrato (Excel)</button>
          </div>
          <div className="tblwrap" style={{ maxHeight: "none" }}>
            <table className="ledger">
              <thead><tr><th>Competência</th><th>Status</th><th>Setor</th><th>Trab.</th><th>Prev.</th><th>Extras</th><th>Noturnas</th><th>Faltas</th><th>Saldo do mês</th><th>Acumulado</th><th></th></tr></thead>
              <tbody>
                {comAcum.map(({ fx, t, fech, ac }: any) => (
                  <tr key={fx.id}>
                    <td style={{ fontWeight: 600 }}>{MESES[fx.mes - 1]}/{fx.ano}</td>
                    <td><span className={`chip ${fech ? "grn" : ""}`}>{fech ? "fechada" : "rascunho"}</span></td>
                    <td>{fx.setor || "—"}</td>
                    <td className="num">{fmtHM(t.tw)}</td>
                    <td className="num">{fmtHM(t.tp)}</td>
                    <td className={`num ${t.ex > 0 ? "pos" : ""}`}>{fmtHM(t.ex)}</td>
                    <td className="num">{fmtHM(t.nt || 0)}</td>
                    <td className={`num ${t.fa > 0 ? "neg" : ""}`}>{fmtHM(t.fa)}</td>
                    <td className={`num ${t.liq > 0 ? "pos" : t.liq < 0 ? "neg" : ""}`}>{fmtHM(t.liq, true)}</td>
                    <td className={`num ${ac != null ? (ac > 0 ? "pos" : ac < 0 ? "neg" : "") : ""}`} style={{ fontWeight: 700 }}>{ac != null ? fmtHM(ac, true) : "—"}</td>
                    <td><div style={{ display: "flex", gap: 6 }}>
                      <button className="btn ghost sm" title="Abrir ficha" onClick={() => { setDraft(fx); setFotos([]); setFechadaAgora(false); setView("lancar"); }}><Pencil size={13} /></button>
                      <button className="btn ghost sm" title="Excel da ficha" onClick={() => exportXLSX(fx)}><FileDown size={13} /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>) : <div className="empty"><History size={22} /><p>Nenhuma ficha deste funcionário ainda.</p></div>)}
        {!fuE && <div className="empty"><History size={22} /><p>Escolha empresa e funcionário para ver o extrato.</p></div>}
      </div>
    );
  };

  /* ---------- FECHAMENTO ---------- */
  const renderFechamento = () => {
    const { mes, ano } = compFech;
    const anoAtu = new Date().getFullYear();
    const anos = [...new Set([anoAtu - 2, anoAtu - 1, anoAtu, anoAtu + 1, ano])].sort();
    const nrm = (t: any) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const linhas = [...empresas].sort((a, b) => a.nome.localeCompare(b.nome)).map((e: any) => {
      const fs = e.funcionarios || [];
      const doMes = fichas.filter((f: any) => f.empresaId === e.id && f.mes === mes && f.ano === ano);
      const fech = doMes.filter((f: any) => f.status === "fechada");
      const temFicha = (fu: any) => fech.some((f: any) => f.funcionarioId === fu.id || nrm(f.funcionario) === nrm(fu.nome));
      const pend = fs.filter((fu: any) => !temFicha(fu));
      const rasc = doMes.length - fech.length;
      return { e, fs, fech, pend, rasc };
    });
    const completas = linhas.filter((l: any) => l.fs.length > 0 && l.pend.length === 0).length;
    return (
      <div className="card">
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h2>Fechamento do mês</h2>
            <p className="lbl" style={{ marginTop: 4 }}>{empresas.length ? `${completas} de ${linhas.length} empresa(s) completa(s) em ${MESES[mes - 1]}/${ano}` : "Cadastre empresas para acompanhar o fechamento"}</p>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <div className="fld" style={{ width: 150 }}><span className="lbl">Mês</span>
              <select value={mes} onChange={(ev) => setCompFech({ ...compFech, mes: +ev.target.value })}>{MESES.map((mm, i) => <option key={mm} value={i + 1}>{mm}</option>)}</select></div>
            <div className="fld" style={{ width: 100 }}><span className="lbl">Ano</span>
              <select value={ano} onChange={(ev) => setCompFech({ ...compFech, ano: +ev.target.value })}>{anos.map((aa) => <option key={aa}>{aa}</option>)}</select></div>
          </div>
        </div>
        {!empresas.length && <div className="empty"><Building2 size={22} /><p>Nenhuma empresa no gaveteiro ainda.</p></div>}
        <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
          {linhas.map(({ e, fs, fech, pend, rasc }: any) => {
            const aberto = !!fechExp[e.id];
            return (
              <div key={e.id} className="gav" style={{ marginTop: 0, borderColor: aberto ? "var(--line-strong)" : "var(--line)" }}>
                <div
                  className="gav-head"
                  role="button"
                  tabIndex={0}
                  aria-expanded={aberto}
                  onClick={() => setFechExp((s: any) => ({ ...s, [e.id]: !s[e.id] }))}
                  onKeyDown={(ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); setFechExp((s: any) => ({ ...s, [e.id]: !s[e.id] })); } }}
                >
                  <div style={{ flex: 1, minWidth: 200 }}><strong>{e.nome}</strong></div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                    {fs.length === 0 ? <span className="chip">sem funcionários</span>
                      : pend.length === 0 ? <span className="stamp green" style={{ fontSize: 10, padding: "5px 11px" }}>Completo</span>
                      : fech.length > 0 ? <span className="chip">parcial</span>
                      : <span className="chip red">não iniciado</span>}
                    <ChevronDown size={16} style={{ transform: aberto ? "rotate(180deg)" : "none", transition: "transform .15s", opacity: .7 }} aria-hidden="true" />
                  </div>
                </div>
                {aberto && (
                  <div className="gav-body">
                    <div className="lbl">{fech.length} de {fs.length} ficha(s) fechada(s){rasc > 0 ? ` · ${rasc} rascunho(s)` : ""}</div>
                    
                    {pend.length > 0 && (
                      <>
                        <div className="lbl" style={{ marginTop: 12 }}>Funcionários pendentes ({pend.length})</div>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
                          {pend.map((fu: any) => (
                            <button key={fu.id} className="chip red" style={{ cursor: "pointer" }} title={`Lançar o ponto de ${fu.nome} em ${MESES[mes - 1]}/${ano}`}
                              onClick={() => abrirLancamento(e, fu, mes, ano)}>+ {fu.nome}</button>
                          ))}
                        </div>
                      </>
                    )}
                    {fech.length > 0 && (
                      <div style={{ marginTop: 14 }}>
                        <button className="btn ghost sm" title="Planilha única" onClick={() => exportResumoMes(e, fech, mes, ano)}><FileSpreadsheet size={13} /> Resumo</button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  /* ---------- BACKUP ---------- */
  const renderBackup = () => {
    const nFunc = empresas.reduce((a: number, e: any) => a + (e.funcionarios || []).length, 0);
    const exportar = () => {
      const dados = { app: "ponto.folha", versao: SCHEMA_VERSAO, exportadoEm: new Date().toISOString(), empresas, fichas };
      const blob = new Blob([JSON.stringify(dados, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `pontofolha_backup_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    };
    const importar = (ev: any) => {
      const file = ev.target.files?.[0]; ev.target.value = "";
      if (!file) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const d = JSON.parse(r.result as string);
          if (!Array.isArray(d.empresas) || !Array.isArray(d.fichas)) throw new Error("estrutura");
          const emps = d.empresas.map(migrarEmpresa);
          const fxsImp = d.fichas.map(migrarFicha);
          pedirConfirmacao(
            `O arquivo contém ${emps.length} empresa(s) e ${d.fichas.length} ficha(s). Isso vai SUBSTITUIR os dados atuais (${empresas.length} empresa(s), ${fichas.length} ficha(s)). Continuar?`,
            () => { salvarEmpresas(emps); salvarFichas(fxsImp); stSet("cp_versao", SCHEMA_VERSAO); setAvisoBackup(""); }
          );
        } catch { setAvisoBackup("Arquivo inválido — selecione um backup gerado por este sistema (.json)."); }
      };
      r.onerror = () => setAvisoBackup("Não consegui ler o arquivo. Tente de novo.");
      r.readAsText(file);
    };
    return (
      <div className="card">
        <h2>Backup e restauração</h2>
        <p className="lbl" style={{ marginTop: 4 }}>Tudo em um arquivo · proteção e transporte entre computadores</p>
        {avisoBackup && <div className="banner"><AlertTriangle size={16} color="var(--red)" /><div>{avisoBackup}</div></div>}
        <hr className="hr" />
        <div className="grid g3">
          <div className="stat"><span className="lbl">Empresas</span><div className="hero-num">{empresas.length}</div></div>
          <div className="stat"><span className="lbl">Funcionários</span><div className="hero-num">{nFunc}</div></div>
          <div className="stat"><span className="lbl">Fichas</span><div className="hero-num">{fichas.length}</div></div>
        </div>
        <hr className="hr" />
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="btn" onClick={exportar}><Download size={14} /> Exportar tudo (.json)</button>
          <label className="btn ghost" style={{ cursor: "pointer" }}><Upload size={14} /> Importar backup
            <input type="file" accept=".json,application/json" hidden onChange={importar} /></label>
        </div>
        <div className="banner info" style={{ marginTop: 18 }}>
          <Database size={16} color="var(--accent-ink)" />
          <div>Os dados vivem neste navegador. <strong>Exporte com frequência</strong> e guarde o arquivo em local seguro. Para usar em outro computador: exporte aqui e importe lá. A importação <strong>substitui</strong> os dados atuais.</div>
        </div>
      </div>
    );
  };

  /* ---------- PAINEL ---------- */
  const renderPainel = () => {
    const hoje = new Date();
    const mesAtu = hoje.getMonth() + 1, anoAtu = hoje.getFullYear();
    const nFunc = empresas.reduce((a: number, e: any) => a + (e.funcionarios || []).length, 0);
    const fechadas = fichas.filter((f: any) => f.status === "fechada");
    const abertasMes = fichas.filter((f: any) => f.mes === mesAtu && f.ano === anoAtu && f.status !== "fechada").length;
    const fechadasMes = fechadas.filter((f: any) => f.mes === mesAtu && f.ano === anoAtu).length;

    const norm = (t: any) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const q = norm(buscaFicha.trim());
    const filtradas = q ? fichas.filter((fx: any) => {
      const emp = empresaDo(fx);
      return norm(fx.funcionario).includes(q) || norm(emp?.nome).includes(q) ||
        norm(`${MESES[fx.mes - 1]} ${fx.ano} ${pad2(fx.mes)}/${fx.ano}`).includes(q);
    }) : fichas;
    const recentes = (q ? filtradas : fichas).slice(0, 8);

    const abrirFicha = (fx: any) => { setDraft(fx); setFotos([]); setFechadaAgora(false); setMenuFicha(null); setView("lancar"); };
    const linhaFicha = (fx: any) => {
      const emp = empresaDo(fx);
      const abertoMenu = menuFicha === fx.id;
      return (
        <div key={fx.id} className="func-row" style={{ position: "relative" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 220, flex: 1, cursor: "pointer" }} onClick={() => abrirFicha(fx)}>
            <div style={{ width: 34, height: 34, borderRadius: "50%", background: "linear-gradient(135deg,#F3E4B5,#C5A04C)", color: "#3a2c0e", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 12, flexShrink: 0 }}>
              {(fx.funcionario || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((s: string) => s[0]?.toUpperCase()).join("") || "?"}
            </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontWeight: 600, fontFamily: "'Fraunces', ui-serif, Georgia, serif" }}>{fx.funcionario || "—"}</div>
                <div className="lbl" style={{ textTransform: "none", letterSpacing: 0, marginTop: 2 }}>{emp?.nome || "?"} · {MESES[fx.mes - 1]}/{fx.ano}{fx.setor ? ` · ${fx.setor}` : ""}</div>
              </div>
          </div>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <span className={`stamp ${fx.status === "fechada" ? "green" : ""}`} style={{ fontSize: 9, padding: "4px 8px" }}>{fx.status === "fechada" ? "Fechada" : "Rascunho"}</span>
            <div style={{ position: "relative" }}>
              <button className="btn ghost sm" aria-label="Ações" onClick={(ev) => { ev.stopPropagation(); setMenuFicha(abertoMenu ? null : fx.id); }}>⋯</button>
              {abertoMenu && (
                <>
                  <div style={{ position: "fixed", inset: 0, zIndex: 20 }} onClick={() => setMenuFicha(null)} />
                  <div style={{ position: "absolute", right: 0, top: "calc(100% + 4px)", background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 8, boxShadow: "0 8px 24px rgba(0,0,0,0.18)", zIndex: 21, minWidth: 200, overflow: "hidden" }}>
                    <button className="menu-item" style={menuItemStyle} onClick={() => abrirFicha(fx)}><Pencil size={13} /> Abrir ficha</button>
                    <button className="menu-item" style={menuItemStyle} onClick={() => { setMenuFicha(null); abrirReciboDaFicha(fx); }}><Receipt size={13} /> Gerar recibo</button>
                    <button className="menu-item" style={menuItemStyle} onClick={() => { setMenuFicha(null); exportXLSX(fx); }}><FileDown size={13} /> Baixar XLSX</button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      );
    };

    // "Ver todas" — agrupado por empresa → competência
    const porEmp: any = {};
    filtradas.forEach((fx: any) => { (porEmp[fx.empresaId] = porEmp[fx.empresaId] || []).push(fx); });
    const idsEmp = Object.keys(porEmp).sort((a, b) => (empresas.find((e: any) => e.id === a)?.nome || "zzz").localeCompare(empresas.find((e: any) => e.id === b)?.nome || "zzz"));

    return (<>
      <div className="card">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h2>Central de fichas</h2>
            <p className="lbl" style={{ marginTop: 4, textTransform: "none", letterSpacing: 0 }}>
              {MESES[mesAtu - 1]}/{anoAtu} · <strong>{abertasMes}</strong> ficha(s) aberta(s) · <strong>{fechadasMes}</strong> fechada(s)
            </p>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className="btn" onClick={() => setView("lancar")}><Camera size={14} /> Lançar ponto</button>
            <button className="btn ghost" onClick={() => setView("recibos")}><Receipt size={14} /> Emitir recibo</button>
            <button className="btn ghost" onClick={() => setView("lancar")}><CalendarCheck size={14} /> Fechar mês</button>
          </div>
        </div>
        <div className="searchbar" style={{ marginTop: 14 }}>
          <Search size={18} style={{ opacity: .55, flexShrink: 0 }} />
          <input value={buscaFicha} onChange={(e) => setBuscaFicha(e.target.value)} placeholder="Buscar por funcionário, empresa ou competência (mês/ano)…" style={{ fontSize: 15 }} />
          {buscaFicha && <button className="mini-x" aria-label="Limpar busca" onClick={() => setBuscaFicha("")}><X size={14} /></button>}
        </div>
        <hr className="hr" />
        <div className="grid g4">
          <div className="stat"><span className="lbl">Empresas</span><div className="hero-num">{empresas.length}</div><div className="sub">cadastradas no sistema</div></div>
          <div className="stat"><span className="lbl">Funcionários</span><div className="hero-num">{nFunc}</div><div className="sub">no gaveteiro geral</div></div>
          <div className="stat"><span className="lbl">Fichas abertas</span><div className={`hero-num ${abertasMes > 0 ? "pos" : ""}`}>{abertasMes}</div><div className="sub">{MESES[mesAtu - 1]}/{anoAtu}</div></div>
          <div className="stat"><span className="lbl">Fichas fechadas</span><div className="hero-num">{fechadasMes}</div><div className="sub">{fechadas.length} no arquivo total</div></div>
        </div>
      </div>

      <div className="card">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
          <div>
            <h2>{q ? `Resultados (${filtradas.length})` : "Fichas recentes"}</h2>
            <p className="lbl" style={{ marginTop: 4, textTransform: "none", letterSpacing: 0 }}>{q ? `Filtrando por "${buscaFicha}"` : "As últimas apurações fechadas ou em andamento"}</p>
          </div>
        </div>
        {!recentes.length && <div className="empty"><CalendarDays size={22} /><p>{q ? `Nada encontrado para "${buscaFicha}".` : "Nenhuma ficha ainda — comece lançando o primeiro cartão de ponto."}</p></div>}
        {recentes.map(linhaFicha)}
        {!q && fichas.length > 8 && (
          <button className="btn ghost sm" style={{ marginTop: 12 }} onClick={() => setPainelVerTodas((v) => !v)}>
            {painelVerTodas ? "Recolher arquivo completo" : `Ver todas as fichas (${fichas.length}) →`}
          </button>
        )}
      </div>

      {(painelVerTodas || q) && idsEmp.length > 0 && (
        <div className="card">
          <h2>Arquivo completo</h2>
          <p className="lbl" style={{ marginTop: 4, textTransform: "none", letterSpacing: 0 }}>Todas as fichas agrupadas por empresa → competência</p>
          {idsEmp.map((id) => {
            const emp = empresas.find((e: any) => e.id === id);
            const lista = porEmp[id];
            const aberto = q ? true : gavFicha === id;
            const porMes: any = {};
            lista.forEach((fx: any) => { const k = `${fx.ano}-${pad2(fx.mes)}`; (porMes[k] = porMes[k] || []).push(fx); });
            const chaves = Object.keys(porMes).sort().reverse();
            return (
              <div key={id} className="gav">
                <div className="gav-head" onClick={() => setGavFicha(aberto ? null : id)}>
                  <div>
                    <strong>{emp?.nome || "Empresa removida"}</strong>
                    <div className="lbl" style={{ marginTop: 3 }}>{lista.length} ficha(s) · {chaves.length} competência(s)</div>
                  </div>
                  <ChevronDown size={16} style={{ transform: aberto ? "rotate(180deg)" : "none", transition: "transform .15s" }} />
                </div>
                {aberto && (
                  <div className="gav-body">
                    {chaves.map((k) => {
                      const [a, m] = k.split("-");
                      return (
                        <div key={k} style={{ marginBottom: 12 }}>
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, borderBottom: "1px solid var(--line)", paddingBottom: 5, marginBottom: 4 }}>
                            <span className="lbl">{MESES[+m - 1]} / {a} · {porMes[k].length} ficha(s)</span>
                          </div>
                          {porMes[k].sort((x: any, y: any) => (x.funcionario || "").localeCompare(y.funcionario || "")).map(linhaFicha)}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>);
  };

  const menuItemStyle: React.CSSProperties = {
    display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "10px 14px",
    background: "transparent", border: 0, cursor: "pointer", fontSize: 13, textAlign: "left", color: "var(--ink)"
  };

  /* ---------- RECIBOS ---------- */
  const nrmNome = (t: any) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const _descontoFaltas = (empId: string, nome: string, funcId: string, mes: any, ano: any, salario: any) => {
    const fx = fichas.find((f: any) => f.empresaId === empId && f.status === "fechada" && f.mes === +mes && f.ano === +ano &&
      (funcId ? f.funcionarioId === funcId : nrmNome(f.funcionario) === nrmNome(nome)));
    if (!fx) return { achou: false, faMin: 0, horasMes: 0, valorHora: 0, valor: 0 };
    const t = totaisDe(fx);
    const horasMes = t.tp / 60;
    const valorHora = horasMes > 0 ? (+salario || 0) / horasMes : 0;
    const valor = valorHora * (t.fa / 60);
    return { achou: true, fx, faMin: t.fa, horasMes, valorHora, valor };
  };
  void _descontoFaltas;

  const renderRecibos = () => {
    /*
     * Sem `|| empresas[0]`.
     *
     * Com o fallback, não escolher empresa fazia o recibo assumir a primeira da
     * lista: os funcionários dela apareciam no seletor, e o nome e a cidade
     * dela iam para o documento. A guarda "selecione a empresa" nunca disparava,
     * porque `emp` era sempre verdadeiro havendo ao menos uma cadastrada.
     *
     * É a mesma família do vazamento do recibo — dado de outra entidade num
     * papel assinado — e só não aparecia nos testes porque o harness tinha uma
     * empresa só, caso em que o fallback acerta sempre.
     */
    const emp = empresas.find((e: any) => e.id === recibo.empresaId) || null;
    /*
     * Aqui NÃO se filtra por situação, ao contrário de Lançar ponto.
     *
     * Lançar é sobre o mês que vem; recibo é sobre o mês que passou — e o
     * último recibo de alguém é justamente o da rescisão. O campo de nome
     * livre (logo abaixo, no `funcs.length > 0`) só existe quando a empresa
     * tem ZERO nomes, então filtrar aqui trancava a porta na cara de quem
     * mais precisa dela: numa empresa com gente, o desligado não tinha
     * caminho nenhum para receber o último papel.
     *
     * A situação vai no rótulo da opção — quem escolhe vê o que está fazendo.
     * É também o que a aba de lote sempre fez: as duas precisam dar a mesma
     * resposta para "quem recebe recibo neste mês".
     */
    const funcs = emp?.funcionarios || [];
    const emDiaria = recibo.modoDiaria;
    const qDiarias = +recibo.qtdDiarias || 0;
    const vDiaria = +recibo.valorDiaria || 0;
    const totalDiarias = qDiarias * vDiaria;
    const rSal = emDiaria ? 0 : (+recibo.salario || 0);
    const rCom = +recibo.comissao || 0;
    // DSR sobre comissão — disponível em TODOS os tipos (diária, salário, valor livre)
    const dsr = recibo.usarDsrComissao
      ? calcularDSR({ base: rCom, diasUteis: recibo.diasUteis, diasDescanso: recibo.diasDescanso })
      : null;
    const jMes = +recibo.jornadaMes || 220;
    // Base mensal de referência p/ descontos: salário nos modos salário/livre; diária × 30 no modo diária
    const baseMensalDesc = emDiaria ? (+recibo.salario || vDiaria * 30) : rSal;
    const valorDia = emDiaria ? (vDiaria || baseMensalDesc / 30) : baseMensalDesc / 30;
    // Base para valor-hora das extras: em diária, usa o campo salário (para calcular extras em dinheiro)
    const salarioBaseExtras = +recibo.salario || 0;
    const valorHoraDesconto = jMes > 0 ? baseMensalDesc / jMes : 0;
    const nDiasDesc = +recibo.descDias || 0;
    const nHorasDesc = +recibo.descHoras || 0;
    const descDiasV = valorDia * nDiasDesc;
    const descHorasV = valorHoraDesconto * nHorasDesc;
    // Descontos por falta — disponíveis em TODOS os tipos
    const valorDesc = recibo.descManual ? (descDiasV + descHorasV) : 0;

    // DSR no modo diária (total/6): só quando o usuário liga explicitamente
    const dsrDiariaSugerido = emDiaria && recibo.usarDsrDiaria ? totalDiarias / 6 : 0;
    const dsrDiariaV = emDiaria && recibo.usarDsrDiaria
      ? (recibo.dsrDiariaValor !== "" && recibo.dsrDiariaValor != null ? +recibo.dsrDiariaValor || 0 : dsrDiariaSugerido)
      : 0;

    // Modo folha: extras 50/100 + DSR sobre extras
    const emFolha = !!recibo.modoFolha;
    const ex50m = +recibo.ex50Min || 0;
    const ex100m = +recibo.ex100Min || 0;
    const valorMinutoNormal = valorMinutoPorSalario(salarioBaseExtras);
    const valorMinutoExtra50 = valorMinutoNormal * 1.5;
    const valorMinutoExtra100 = valorMinutoNormal * 2;
    const valorHora = valorMinutoNormal * 60;
    const duMes = +recibo.diasUteisMes || 0;
    const ddMes = +recibo.diasDescMes || 0;
    const vEx50 = emFolha ? ex50m * valorMinutoExtra50 : 0;
    const vEx100 = emFolha ? ex100m * valorMinutoExtra100 : 0;
    const vDsrFolha = emFolha && duMes > 0 ? ((vEx50 + vEx100) / duMes) * ddMes : 0;

    const total = emDiaria
      ? totalDiarias + rCom + (dsr ? dsr.valor : 0) + dsrDiariaV + vEx50 + vEx100 + vDsrFolha - valorDesc
      : (rSal + rCom + (dsr ? dsr.valor : 0) - valorDesc + vEx50 + vEx100 + vDsrFolha);
    // Monta uma vez o conteúdo do recibo; quem entrega escolhe o formato.
    const montarRecibo = (): { titulo: string; html: string; pdf: ReciboDados } => {
      const nome = recibo.funcNome || "____________________";
      const empN = emp?.nome || "____________________";
      const ref = recibo.referente || "pagamento de salário";
      const cidade = emp?.cidade || "____________";
      const hoje = new Date().toLocaleDateString("pt-BR");
      let composicao = "";
      if (emDiaria && qDiarias > 0) {
        const sal = +recibo.salario || 0;
        const salDia = sal > 0 ? sal / 30 : 0;
        const usaSalDia = salDia > 0 && Math.abs(vDiaria - salDia) < 0.01;
        const partesD = [`${qDiarias} dia(s) × ${brl(vDiaria)}${usaSalDia ? " — salário-dia" : ""} = ${brl(totalDiarias)}`];
        if (rCom > 0) partesD.push(`comissão = ${brl(rCom)}`);
        if (vEx50 > 0) partesD.push(`${ex50m} min × ${brlPrec(valorMinutoExtra50, 5)} (minuto extra 50%) = ${brl(vEx50)}`);
        if (vEx100 > 0) partesD.push(`${ex100m} min × ${brlPrec(valorMinutoExtra100, 5)} (minuto extra 100%) = ${brl(vEx100)}`);
        if (vDsrFolha > 0) partesD.push(`DSR sobre extras = ${brl(vDsrFolha)}`);
        if (dsrDiariaV > 0) partesD.push(`DSR = ${brl(dsrDiariaV)}`);
        if (dsr && dsr.valor > 0) partesD.push(`DSR sobre comissão = ${brl(dsr.valor)}`);
        if (valorDesc > 0) partesD.push(`descontos = − ${brl(valorDesc)}`);
        composicao = ` (${partesD.join("; ")})`;
      } else if (emFolha) {
        const partes: string[] = [];
        if (rSal > 0) partes.push(`${brl(rSal)} de salário`);
        if (vEx50 > 0) partes.push(`${ex50m} min × ${brlPrec(valorMinutoExtra50, 5)} (minuto extra 50%) = ${brl(vEx50)}`);
        if (vEx100 > 0) partes.push(`${ex100m} min × ${brlPrec(valorMinutoExtra100, 5)} (minuto extra 100%) = ${brl(vEx100)}`);
        if (vDsrFolha > 0) partes.push(`DSR sobre extras = ${brl(vDsrFolha)}`);
        if (rCom > 0) partes.push(`comissão = ${brl(rCom)}`);
        if (dsr && dsr.valor > 0) partes.push(`DSR sobre comissão = ${brl(dsr.valor)}`);
        if (valorDesc > 0) partes.push(`descontos = − ${brl(valorDesc)}`);
        if (partes.length) composicao = ` (sendo ${partes.join("; ")})`;
      } else if (valorDesc > 0) {
        const dd = [];
        if (nDiasDesc) dd.push(`${nDiasDesc} dia(s)`);
        if (nHorasDesc) dd.push(`${nHorasDesc}h`);
        composicao = ` (já descontado(s) ${dd.join(" e ")}, no valor de ${brl(valorDesc)})`;
      }
      return {
        titulo: `Recibo ${nome}`,
        html: reciboSecaoHTML({ empN, cidade, nome, total, composicao, ref, hoje }),
        pdf: { empN, cidade, nome, valorFmt: brl(total), composicao, ref, hoje },
      };
    };
    const gerarPDF = () => {
      const r = montarRecibo();
      if (baixarReciboPDF([r.pdf], `${r.titulo}.pdf`)) setAvisoRecibo("");
      else setAvisoRecibo("Não consegui gerar o PDF neste navegador. Use “Abrir para imprimir”.");
    };
    const abrirParaImprimir = () => {
      const r = montarRecibo();
      if (abrirJanelaRecibos(r.titulo, r.html)) setAvisoRecibo("");
    };
    const empL = empresas.find((e: any) => e.id === lote.empresaId);
    const funcsL = empL?.funcionarios || [];
    const dsrLoteDe = (sal: number) => (lote.usarDSR && sal > 0) ? calcularDSR({ salario: sal, diasUteis: lote.diasUteis, diasDescanso: lote.diasDescanso }).valor : 0;
    const prontos = funcsL.filter((fu: any) => +lote.salarios[fu.id] > 0);
    const pulados = funcsL.filter((fu: any) => !(+lote.salarios[fu.id] > 0));
    const totalLote = prontos.reduce((a: number, fu: any) => { const sal = +lote.salarios[fu.id] || 0; return a + sal + dsrLoteDe(sal); }, 0);
    const montarLote = () => {
      const ref = lote.referente || "pagamento de salário";
      const cidade = empL?.cidade || "____________";
      const hoje = new Date().toLocaleDateString("pt-BR");
      type Linha = { nome: string; total: number; composicao: string; ref: string; cidade: string; hoje: string };
      const linhas: Linha[] = prontos.map((fu: any) => {
        const sal = +lote.salarios[fu.id] || 0, d = dsrLoteDe(sal);
        const composicao = lote.usarDSR ? ` (sendo ${brl(sal)} de salário e ${brl(d)} de DSR)` : "";
        return { nome: fu.nome, total: sal + d, composicao, ref, cidade, hoje };
      });
      return {
        titulo: `Recibos ${empL.nome}`,
        html: linhas.map((l) => reciboSecaoHTML({ empN: empL.nome, ...l })).join("\n"),
        pdf: linhas.map((l): ReciboDados => ({
          empN: empL.nome, cidade: l.cidade, nome: l.nome,
          valorFmt: brl(l.total), composicao: l.composicao, ref: l.ref, hoje: l.hoje,
        })),
      };
    };
    const gerarLote = () => {
      const r = montarLote();
      if (baixarReciboPDF(r.pdf, `${r.titulo}.pdf`)) setAvisoRecibo("");
      else setAvisoRecibo("Não consegui gerar o PDF neste navegador. Use “Abrir para imprimir”.");
    };
    const abrirLoteParaImprimir = () => {
      const r = montarLote();
      if (abrirJanelaRecibos(r.titulo, r.html)) setAvisoRecibo("");
    };
    const tipo: "diaria" | "salario" | "livre" =
      recibo.modoDiaria ? "diaria" : recibo.modoLivre ? "livre" : "salario";
    const setTipo = (t: "diaria" | "salario" | "livre") => {
      setRecibo({ ...recibo, modoDiaria: t === "diaria", modoLivre: t === "livre" });
    };

    // Motivo de desabilitar o botão
    let motivoDisabled = "";
    if (!emp) motivoDisabled = "selecione a empresa";
    else if (!recibo.funcNome) motivoDisabled = tipo === "diaria" ? "informe o nome do avulso ou funcionário" : "selecione o funcionário";
    else if (!(total > 0)) motivoDisabled = tipo === "diaria" ? "informe a quantidade e o valor da diária" : "informe o salário / valor";

    // Prévia do cupom (mesmas linhas do PDF)
    const previewLinhas: { l: string; v: string; neg?: boolean }[] = [];
    if (emDiaria && qDiarias > 0) {
      const sal = +recibo.salario || 0;
      const salDia = sal > 0 ? sal / 30 : 0;
      const usaSalDia = salDia > 0 && Math.abs(vDiaria - salDia) < 0.01;
      previewLinhas.push({ l: `${qDiarias} diária(s) × ${brl(vDiaria)}${usaSalDia ? " (salário ÷ 30)" : ""}`, v: brl(totalDiarias) });
    }
    if (!emDiaria && rSal > 0) previewLinhas.push({ l: "Salário", v: brl(rSal) });
    if (rCom > 0) previewLinhas.push({ l: "Comissão", v: brl(rCom) });
    if (dsr && dsr.valor > 0) previewLinhas.push({ l: "DSR sobre comissão", v: brl(dsr.valor) });
    if (vEx50 > 0) previewLinhas.push({ l: `Extras 50%: ${ex50m} min × ${brlPrec(valorMinutoExtra50, 5)}`, v: brl(vEx50) });
    if (vEx100 > 0) previewLinhas.push({ l: `Extras 100%: ${ex100m} min × ${brlPrec(valorMinutoExtra100, 5)}`, v: brl(vEx100) });
    if (vDsrFolha > 0) previewLinhas.push({ l: "DSR sobre extras", v: brl(vDsrFolha) });
    if (emDiaria && dsrDiariaV > 0) previewLinhas.push({ l: "DSR (repouso semanal)", v: brl(dsrDiariaV) });
    if (valorDesc > 0) previewLinhas.push({ l: "Descontos", v: `− ${brl(valorDesc)}`, neg: true });

    const salarioCadastrado = (() => {
      if (!emp || !recibo.funcNome) return null;
      const ff = funcs.find((x: any) => x.nome === recibo.funcNome);
      return ff?.salario != null && ff?.salario !== "" ? +ff.salario : null;
    })();

    const docPreview = (
      <div className="rec-doc">
        <div className="rec-doc-hd">
          <div className="rec-doc-title">RECIBO DE PAGAMENTO</div>
          <div className="rec-doc-num">Nº {new Date().getFullYear()}-{String(Math.floor(Math.random() * 900000) + 100000)}</div>
        </div>
        <div className="rec-doc-body">
          <div className="rec-doc-field">
            <span className="rec-doc-label">Recebemos de</span>
            <span className="rec-doc-value">{emp?.nome || "— empresa —"}</span>
          </div>
          <div className="rec-doc-field">
            <span className="rec-doc-label">A importância de</span>
            <span className="rec-doc-value big">{brl(total)}</span>
          </div>
          <div className="rec-doc-ref">
            <span className="rec-doc-label">Referente a</span>
            <span className="rec-doc-value">{recibo.referente || (tipo === "diaria" ? "diárias de serviço avulso" : "pagamento de salário")}</span>
            {previewLinhas.length ? (
              <div className="rec-doc-itens">
                {previewLinhas.map((li, i) => (
                  <div key={i} className="rec-doc-item">
                    <span>{li.l}</span>
                    <span className={`val${li.neg ? " neg" : ""}`}>{li.v}</span>
                  </div>
                ))}
              </div>
            ) : <div className="rec-doc-empty">Preencha os valores para ver a composição.</div>}
          </div>
          <div className="rec-doc-field">
            <span className="rec-doc-label">Beneficiário</span>
            <span className="rec-doc-value">{recibo.funcNome || "— funcionário —"}</span>
          </div>
        </div>
        <div className="rec-doc-foot">
          <div className="rec-doc-sign">
            <div className="rec-doc-sign-line"></div>
            <span>{recibo.funcNome || "Assinatura do(a) empregado(a)"}</span>
          </div>
          <div className="rec-doc-meta">
            <span>{emp?.cidade || "Cidade"}</span>
            <span>{new Date().toLocaleDateString("pt-BR")}</span>
          </div>
        </div>
      </div>
    );

    return (<>
      {/* Fechada por padrão: quem vem aqui quase sempre quer emitir um recibo,
          não conferir uma conta. Fica à mão sem roubar a tela. */}
      <CalculadoraFolha />

      <div className="rec-tabs" role="tablist">
        <button role="tab" aria-selected={reciboAba === "ind"} className={reciboAba === "ind" ? "on" : ""} onClick={() => setReciboAba("ind")}>Recibo individual</button>
        <button role="tab" aria-selected={reciboAba === "lote"} className={reciboAba === "lote" ? "on" : ""} onClick={() => setReciboAba("lote")}>Recibos em lote</button>
      </div>

      {reciboAba === "ind" && (
        <div className="card rec-card">
          {avisoRecibo && <div className="banner info" style={{ margin: 0, borderRadius: 0, borderBottom: "1px solid var(--line)" }}><AlertTriangle size={16} color="var(--accent-ink)" /><div>{avisoRecibo}</div></div>}
          <div className="rec-split">
            <div className="rec-form">
              <div className="rec-form-head">
                <div>
                  <div className="rec-form-label">Recibo individual</div>
                  <div className="rec-form-title">{tipo === "diaria" ? "Diária" : tipo === "salario" ? "Salário" : "Valor livre"}</div>
                </div>
                <div className="rec-seg rec-seg-clean" role="tablist" aria-label="Tipo de recibo">
                  <button role="tab" aria-selected={tipo === "salario"} className={tipo === "salario" ? "on" : ""} onClick={() => setTipo("salario")}>SALÁRIO</button>
                  <button role="tab" aria-selected={tipo === "diaria"} className={tipo === "diaria" ? "on" : ""} onClick={() => setTipo("diaria")}>DIÁRIA</button>
                  <button role="tab" aria-selected={tipo === "livre"} className={tipo === "livre" ? "on" : ""} onClick={() => setTipo("livre")}>LIVRE</button>
                </div>
              </div>

              <div className="rec-form-body">
                {/* Empresa e funcionário */}
                <div className="rec-form-section">
                  <div className="rec-section-title">Identificação</div>
                  <div className="grid g2">
                    <div className="fld">
                      <span className="lbl">Empresa</span>
                      <select value={recibo.empresaId} onChange={(e) => { const ne = empresas.find((x: any) => x.id === e.target.value); trocarPessoaDoRecibo({ empresaId: ne?.id || "", funcNome: "", funcId: "" }); }}>
                        <option value="">— selecione —</option>
                        {empresas.map((e: any) => <option key={e.id} value={e.id}>{e.nome}</option>)}
                      </select>
                    </div>
                    <div className="fld">
                      <span className="lbl">{tipo === "diaria" ? "Nome do avulso / funcionário" : "Funcionário"}</span>
                      {funcs.length > 0
                        ? <select value={recibo.funcNome} onChange={(e) => {
                            const ff = funcs.find((x: any) => x.nome === e.target.value);
                            const salStr = ff?.salario != null && ff?.salario !== "" ? String(ff.salario) : "";
                            const salNum = +salStr || 0;
                            // `salario` e `valorDiaria` sem fallback para o valor
                            // anterior: funcionário sem salário cadastrado deve
                            // aparecer vazio, e não herdar o do colega anterior.
                            trocarPessoaDoRecibo({
                              funcNome: e.target.value,
                              funcId: ff?.id || "",
                              salario: salStr,
                              valorDiaria: tipo === "diaria" ? valorDiariaPorSalario(salNum) : "",
                            });
                          }}>
                            <option value="">— selecione —</option>
                            {funcs.map((fu: any) => {
                              const st = normStatus(fu.status);
                              return <option key={fu.id} value={fu.nome}>{fu.nome}{st !== "ativo" ? ` (${ROTULO_STATUS[st]})` : ""}</option>;
                            })}
                          </select>
                        : <input value={recibo.funcNome} onChange={(e) => setRecibo({ ...recibo, funcNome: e.target.value })} placeholder="Nome do funcionário" />}
                      {recibo.funcNome && (salarioCadastrado != null
                        ? <span className="rec-hint">salário cadastrado: <strong style={{ color: "var(--ink)", fontFamily: "var(--mono)" }}>{brl(salarioCadastrado)}</strong></span>
                        : funcs.find((x: any) => x.nome === recibo.funcNome)
                          ? <span className="rec-hint warn">sem salário no cadastro · <a className="link" onClick={() => { const ff = funcs.find((x: any) => x.nome === recibo.funcNome); if (ff) { setGaveta(emp.id); setFuncForm({ ...ff, empresaId: emp.id }); } }}>cadastrar</a></span>
                          : null)}
                    </div>
                  </div>
                </div>

                {/* Base de cálculo */}
                <div className="rec-form-section">
                  <div className="rec-section-title">Base de cálculo</div>
                  {tipo === "diaria" && (
                    <div className="grid g2">
                      <div className="fld"><span className="lbl">Quantidade de diárias</span>
                        <input className="mono" type="number" step="1" value={recibo.qtdDiarias} onChange={(e) => setRecibo({ ...recibo, qtdDiarias: e.target.value })} placeholder="0" /></div>
                      <div className="fld"><span className="lbl">Valor da diária (R$)
                        {(() => { const sal = +recibo.salario || 0; const salDia = sal > 0 ? sal / 30 : 0; return salDia > 0 && Math.abs((+recibo.valorDiaria || 0) - salDia) < 0.01 ? <span className="rec-auto-tag">auto · salário ÷ 30</span> : null; })()}
                        </span>
                        <input className="mono" type="number" step="0.01" value={recibo.valorDiaria} onChange={(e) => setRecibo({ ...recibo, valorDiaria: e.target.value })} placeholder="0,00" /></div>
                    </div>
                  )}
                  {tipo === "salario" && (
                    <div className="fld"><span className="lbl">Salário fixo (R$)</span>
                      <input className="mono" type="number" step="0.01" value={recibo.salario} onChange={(e) => setRecibo({ ...recibo, salario: e.target.value })} placeholder="0,00" /></div>
                  )}
                  {tipo === "livre" && (
                    <div className="fld"><span className="lbl">Valor do recibo (R$)</span>
                      <input className="mono" type="number" step="0.01" value={recibo.salario} onChange={(e) => setRecibo({ ...recibo, salario: e.target.value })} placeholder="0,00" /></div>
                  )}
                  {tipo === "diaria" && (
                    <label className="rec-chk">
                      <input type="checkbox" checked={!!recibo.usarDsrDiaria} onChange={(e) => setRecibo({ ...recibo, usarDsrDiaria: e.target.checked, dsrDiariaValor: e.target.checked ? recibo.dsrDiariaValor : "" })} />
                      Incluir DSR (repouso semanal) — total ÷ 6
                    </label>
                  )}
                  {tipo === "diaria" && recibo.usarDsrDiaria && (
                    <div className="fld"><span className="lbl">DSR (R$) · sugerido {brl(dsrDiariaSugerido)}</span>
                      <input className="mono" type="number" step="0.01" value={recibo.dsrDiariaValor} onChange={(e) => setRecibo({ ...recibo, dsrDiariaValor: e.target.value })} placeholder={dsrDiariaSugerido.toFixed(2)} /></div>
                  )}
                </div>

                {/* Comissão e DSR */}
                <div className="rec-form-section">
                  <div className="rec-section-title">Comissão</div>
                  <div className="fld">
                    <span className="lbl">Comissão (R$)</span>
                    <input className="mono" type="number" step="0.01" value={recibo.comissao} onChange={(e) => setRecibo({ ...recibo, comissao: e.target.value })} placeholder="0,00" />
                  </div>
                  <label className="rec-chk">
                    <input type="checkbox" checked={!!recibo.usarDsrComissao} onChange={(e) => setRecibo({ ...recibo, usarDsrComissao: e.target.checked })} />
                    Calcular DSR sobre a comissão
                  </label>
                  {recibo.usarDsrComissao && (
                    <div className="grid g3">
                      <div className="fld"><span className="lbl">Dias úteis</span>
                        <input className="mono" type="number" value={recibo.diasUteis} onChange={(e) => setRecibo({ ...recibo, diasUteis: e.target.value })} /></div>
                      <div className="fld"><span className="lbl">Domingos + feriados</span>
                        <input className="mono" type="number" value={recibo.diasDescanso} onChange={(e) => setRecibo({ ...recibo, diasDescanso: e.target.value })} /></div>
                      <div className="fld"><span className="lbl">DSR sobre comissão</span>
                        <input className="mono" value={dsr ? brl(dsr.valor) : "—"} disabled /></div>
                    </div>
                  )}
                </div>

                {/* Extras */}
                <div className="rec-form-section">
                  <label className="rec-chk">
                    <input type="checkbox" checked={!!recibo.modoFolha} onChange={(e) => setRecibo({ ...recibo, modoFolha: e.target.checked })} />
                    {tipo === "diaria" ? "Incluir extras da ficha (50% / 100%)" : "Incluir extras da folha (50% / 100%)"}
                  </label>
                  {recibo.modoFolha && (
                    <>
                      {/* Horas na frente porque é assim que o extra é informado ao
                          escritório; o minuto fica junto por ser a base da conta. */}
                      <div className="rec-mini">
                        <span><strong>{fmtHM(ex50m)}</strong> a 50% <em style={{ opacity: 0.7 }}>({ex50m} min)</em></span>
                        <span>·</span>
                        <span><strong>{fmtHM(ex100m)}</strong> a 100% <em style={{ opacity: 0.7 }}>({ex100m} min)</em></span>
                      </div>
                      <label className="rec-chk">
                        <input type="checkbox" checked={!!recibo.usarDSR} onChange={(e) => setRecibo({ ...recibo, usarDSR: e.target.checked })} />
                        DSR sobre extras
                      </label>
                      <details className="rec-adv">
                        <summary>Ajustes avançados</summary>
                        <div className="rec-adv-body">
                          <div className="grid g3">
                            <div className="fld"><span className="lbl">Extras 50%</span>
                              <CampoDuracao id="ex50" minutos={recibo.ex50Min} onChange={(m) => setRecibo({ ...recibo, ex50Min: m })} /></div>
                            <div className="fld"><span className="lbl">Extras 100%</span>
                              <CampoDuracao id="ex100" minutos={recibo.ex100Min} onChange={(m) => setRecibo({ ...recibo, ex100Min: m })} /></div>
                            <div className="fld"><span className="lbl">Jornada mensal</span>
                              <input className="mono" value={`${JORNADA_MENSAL_PADRAO}h`} disabled /></div>
                          </div>
                          <div className="grid g3" style={{ marginTop: 8 }}>
                            <div className="fld"><span className="lbl">Dias úteis do mês</span>
                              <input className="mono" type="number" value={recibo.diasUteisMes} onChange={(e) => setRecibo({ ...recibo, diasUteisMes: e.target.value })} /></div>
                            <div className="fld"><span className="lbl">Domingos + feriados</span>
                              <input className="mono" type="number" value={recibo.diasDescMes} onChange={(e) => setRecibo({ ...recibo, diasDescMes: e.target.value })} /></div>
                            <div className="fld"><span className="lbl">Valor do minuto</span>
                              <input className="mono" value={brlPrec(valorMinutoNormal, 5)} disabled /></div>
                          </div>
                          <p className="rec-hint" style={{ marginTop: 8 }}>minuto = salário ÷ 220 ÷ 60 · hora = {brlPrec(valorHora, 4)} · DSR = (extras) ÷ dias úteis × (domingos+feriados)</p>
                        </div>
                      </details>
                    </>
                  )}
                </div>

                {/* Descontos */}
                <div className="rec-form-section">
                  <label className="rec-chk">
                    <input type="checkbox" checked={recibo.descManual} onChange={(e) => setRecibo({ ...recibo, descManual: e.target.checked })} />
                    Descontar faltas (dias / horas)
                  </label>
                  {recibo.descManual && (
                    <div className="grid g3">
                      <div className="fld"><span className="lbl">Dias a descontar</span>
                        <input className="mono" type="number" step="1" value={recibo.descDias} onChange={(e) => setRecibo({ ...recibo, descDias: e.target.value })} placeholder="0" /></div>
                      <div className="fld"><span className="lbl">Horas a descontar</span>
                        <input className="mono" type="number" step="0.5" value={recibo.descHoras} onChange={(e) => setRecibo({ ...recibo, descHoras: e.target.value })} placeholder="0" /></div>
                      <div className="fld"><span className="lbl">Jornada mensal (h)</span>
                        <input className="mono" type="number" value={recibo.jornadaMes} onChange={(e) => setRecibo({ ...recibo, jornadaMes: e.target.value })} placeholder="220" /></div>
                    </div>
                  )}
                </div>

                {/* Referente a */}
                <div className="rec-form-section">
                  <div className="rec-section-title">Referência</div>
                  <div className="fld">
                    <span className="lbl">Referente a</span>
                    <textarea value={recibo.referente} onChange={(e) => setRecibo({ ...recibo, referente: e.target.value })} placeholder={tipo === "diaria" ? "Ex.: diárias de serviço avulso" : "Ex.: pagamento de salário de junho/2026"} rows={2} />
                  </div>
                </div>

                {/* Calculadora rápida */}
                <div className="rec-form-section">
                  <label className="rec-chk" style={{ marginBottom: 6 }}>
                    <input type="checkbox" checked={calc.aberta} onChange={() => setCalc({ ...calc, aberta: !calc.aberta })} />
                    Calculadora rápida
                  </label>
                  {calc.aberta && <MiniCalc calc={calc} setCalc={setCalc} />}
                </div>
              </div>

              <div className="rec-form-foot">
                <div className="rec-form-total">
                  <span className="rec-form-label">Total do recibo</span>
                  <span className="rec-form-total-val">{brl(total)}</span>
                </div>
                <div className="rec-form-actions">
                  <button className="btn ghost" disabled={!!motivoDisabled} onClick={abrirParaImprimir} title={motivoDisabled || "Abre a janela de impressão do navegador"}>Abrir para imprimir</button>
                  <button className="btn" disabled={!!motivoDisabled} onClick={gerarPDF} title={motivoDisabled || "Baixar o arquivo PDF"}><FileText size={14} /> Baixar PDF</button>
                </div>
                {motivoDisabled && <span className="rec-form-reason">{motivoDisabled}</span>}
              </div>
            </div>

            <div className="rec-paper">
              <span className="rec-paper-label">Prévia do recibo</span>
              {docPreview}
            </div>
          </div>
        </div>
      )}

      {reciboAba === "lote" && (
        <div className="card">
          <h2>Recibos em lote</h2>
          <p className="lbl" style={{ marginTop: 4 }}>Todos os funcionários de uma empresa · um PDF com um recibo por página</p>
          <hr className="hr" />
          <div className="grid g2">
            <div className="fld"><span className="lbl">Empresa</span>
              <select value={lote.empresaId} onChange={(e) => { const ne = empresas.find((x: any) => x.id === e.target.value); const sal: any = {}; (ne?.funcionarios || []).forEach((fu: any) => { sal[fu.id] = fu.salario ?? ""; }); setLote({ ...lote, empresaId: ne?.id || "", salarios: sal }); }}>
                <option value="">— selecione —</option>
                {empresas.map((e: any) => <option key={e.id} value={e.id}>{e.nome}</option>)}
              </select></div>
            <div className="fld"><span className="lbl">Referente a</span>
              <input value={lote.referente} onChange={(e) => setLote({ ...lote, referente: e.target.value })} placeholder="Ex.: pagamento de salário de junho/2026" /></div>
          </div>
          {empL && (funcsL.length ? (<>
            <label className="rec-toggle" style={{ marginTop: 14 }}>
              <input type="checkbox" checked={lote.usarDSR} onChange={(e) => setLote({ ...lote, usarDSR: e.target.checked })} /> Incluir DSR nos valores
            </label>
            {lote.usarDSR && <div className="grid g2" style={{ marginTop: 10 }}>
              <div className="fld"><span className="lbl">Dias úteis</span><input className="mono" type="number" value={lote.diasUteis} onChange={(e) => setLote({ ...lote, diasUteis: e.target.value })} /></div>
              <div className="fld"><span className="lbl">Domingos + feriados</span><input className="mono" type="number" value={lote.diasDescanso} onChange={(e) => setLote({ ...lote, diasDescanso: e.target.value })} /></div>
            </div>}
            <div className="tblwrap" style={{ maxHeight: "none", marginTop: 14 }}>
              <table className="ledger">
                <thead><tr><th>Funcionário</th><th>Salário (R$)</th>{lote.usarDSR && <th>DSR</th>}<th>Total</th><th style={{ width: 40 }}></th></tr></thead>
                <tbody>
                  {funcsL.map((fu: any) => {
                    const sal = +lote.salarios[fu.id] || 0;
                    const d = dsrLoteDe(sal);
                    const sem = !(sal > 0);
                    return (
                      <tr key={fu.id} className={`lote-row ${sem ? "sem" : ""}`}>
                        <td><strong>{fu.nome}</strong>
                          {/* Mesmo rótulo do seletor individual: o lote sempre
                              listou todo mundo, mas sem dizer quem era. */}
                          {normStatus(fu.status) !== "ativo" && <div className="semlabel">— {ROTULO_STATUS[normStatus(fu.status)]}</div>}
                          {sem && <div className="semlabel">— sem salário</div>}</td>
                        <td><input className="tin" style={{ width: 110, textAlign: "right" }} type="number" step="0.01" value={lote.salarios[fu.id] ?? ""} placeholder="0,00"
                          onChange={(e) => setLote({ ...lote, salarios: { ...lote.salarios, [fu.id]: e.target.value } })} /></td>
                        {lote.usarDSR && <td className="num">{sal > 0 ? brl(d) : "—"}</td>}
                        <td className="num" style={{ fontWeight: 700 }}>{sal > 0 ? brl(sal + d) : "—"}</td>
                        <td>{!sem && <input type="checkbox" checked disabled title="Incluído no lote" />}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="rec-sticky">
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600 }}>
                <input type="checkbox" checked={!!lote.salvar} onChange={(e) => setLote({ ...lote, salvar: e.target.checked })} />
                Salvar estes salários no gaveteiro
              </label>
              <div style={{ flex: 1 }}>
                <span className="lbl">Total do lote ({prontos.length} recibo{prontos.length === 1 ? "" : "s"})</span>
                <div className="hero-num" style={{ fontSize: 24, marginTop: 2 }}>{brl(totalLote)}</div>
              </div>
              <button className="btn" disabled={!prontos.length} onClick={gerarLote}><FileText size={14} /> Baixar {prontos.length || ""} recibo{prontos.length === 1 ? "" : "s"} em PDF</button>
              <button className="btn ghost" disabled={!prontos.length} onClick={abrirLoteParaImprimir} title="Abre a janela de impressão do navegador">Abrir para imprimir</button>
              {pulados.length > 0 && <span className="reason">Sem salário: {pulados.map((f: any) => f.nome).join(", ")}</span>}
            </div>
          </>) : <p className="lbl" style={{ marginTop: 14, textTransform: "none", letterSpacing: 0 }}>Esta empresa ainda não tem funcionários no gaveteiro.</p>)}
        </div>
      )}
    </>);
  };


  /* ---------- DSR ---------- */
  const renderDSR = () => {
    const r = calcularDSR({ salario: dsrCalc.salario, diasUteis: dsrCalc.diasUteis, diasDescanso: dsrCalc.diasDescanso });
    return (
      <div className="card">
        <h2>Calculadora de DSR</h2>
        <p className="lbl" style={{ marginTop: 4 }}>Só calcula — não emite recibo nem salva nada</p>
        <div className="banner" style={{ marginTop: 12 }}><AlertTriangle size={16} color="var(--red)" /><div><strong>Fórmula provisória.</strong> Assim que você enviar a fórmula oficial, troco aqui.</div></div>
        <hr className="hr" />
        <div className="grid g3">
          <div className="fld"><span className="lbl">Salário / base (R$)</span><input className="mono" type="number" step="0.01" value={dsrCalc.salario} onChange={(e) => setDsrCalc({ ...dsrCalc, salario: e.target.value })} placeholder="0,00" /></div>
          <div className="fld"><span className="lbl">Dias úteis no mês</span><input className="mono" type="number" value={dsrCalc.diasUteis} onChange={(e) => setDsrCalc({ ...dsrCalc, diasUteis: e.target.value })} /></div>
          <div className="fld"><span className="lbl">Domingos + feriados</span><input className="mono" type="number" value={dsrCalc.diasDescanso} onChange={(e) => setDsrCalc({ ...dsrCalc, diasDescanso: e.target.value })} /></div>
        </div>
        <hr className="hr" />
        <div><span className="lbl">DSR</span>
          <div className="hero-num" style={{ fontSize: 40, marginTop: 6, color: "var(--accent-ink)" }}>{brl(r.valor)}</div>
          <span className="lbl" style={{ textTransform: "none", letterSpacing: 0 }}>{r.detalhe}</span></div>
      </div>
    );
  };

  /* ---------- CONFIGURAÇÕES ---------- */
  const renderConfig = () => {
    const salvarChave = () => { stSet("cp_ak", cfgKey.trim()); setCfgAberto(true); setTimeout(() => setCfgAberto(false), 2000); };
    const limparChave = () => { setCfgKey(""); stSet("cp_ak", ""); };
    const tabs: { key: "geral" | "backup" | "usuarios" | "folha" | "filtros"; label: string }[] = [
      ...(isAdminGeral ? [{ key: "usuarios" as const, label: "Usuários" }] : []),
      { key: "folha", label: "Folha · rubricas" },
      { key: "filtros", label: "Arquivos · filtros" },
      { key: "backup", label: "Backup e dados" },
      { key: "geral", label: "Avançado" },
    ];
    const abaAtual = tabs.some((t) => t.key === cfgTab) ? cfgTab : tabs[0].key;

    const incluirRubrica = () => {
      const nome = novaRub.nome.trim();
      if (!nome) return;
      if (rubricas.some((r) => r.nome.toLowerCase() === nome.toLowerCase())) {
        setErroRub(`Já existe uma rubrica chamada "${nome}".`); return;
      }
      setErroRub("");
      gravarRubricas([...rubricas, { id: novaRubricaId(), nome, efeito: novaRub.efeito, clt: false }]);
      setNovaRub({ nome: "", efeito: "abona" });
    };

    return (
      <div>
        <div className="tabs" role="tablist" style={{ display: "flex", gap: 6, marginBottom: 14, borderBottom: "1px solid var(--line)" }}>
          {tabs.map((t) => (
            <button key={t.key} role="tab" aria-selected={abaAtual === t.key}
              className={`btn ghost ${abaAtual === t.key ? "primary" : ""}`}
              style={{ borderRadius: 0, borderBottom: abaAtual === t.key ? "2px solid var(--accent)" : "2px solid transparent" }}
              onClick={() => setCfgTab(t.key)}>{t.label}</button>
          ))}
        </div>
        {abaAtual === "folha" && (
          <div className="card">
            <h2>Rubricas de justificativa</h2>
            <p className="lbl" style={{ marginTop: 4 }}>Valem para todas as empresas e para todo o escritório · renomeie, inclua ou remova · quem <strong>abona</strong> zera as horas previstas do dia, quem <strong>desconta</strong> mantém o dia devido</p>
            {erroRubBanco && <p className="reason" style={{ marginTop: 8 }}>{erroRubBanco}</p>}
            <hr className="hr" />
            <div className="tblwrap">
              <table className="ledger">
                <thead><tr><th style={{ width: "55%" }}>Rubrica</th><th>Efeito na apuração</th><th style={{ width: 60 }}></th></tr></thead>
                <tbody>
                  {rubricas.map((r, i) => (
                    <tr key={r.id}>
                      <td>
                        <input value={r.nome}
                          onChange={(e) => gravarRubricas(rubricas.map((x, j) => j === i ? { ...x, nome: e.target.value } : x))} />
                      </td>
                      <td>
                        <select value={r.efeito}
                          onChange={(e) => gravarRubricas(rubricas.map((x, j) => j === i ? { ...x, efeito: e.target.value as "abona" | "desconta" } : x))}>
                          <option value="abona">Abona o dia</option>
                          <option value="desconta">Desconta o dia</option>
                        </select>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <button className="btn ghost" title={`Remover ${r.nome}`}
                          onClick={() => gravarRubricas(rubricas.filter((_, j) => j !== i))}><Trash2 size={13} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <hr className="hr" />
            <div className="grid g3" style={{ alignItems: "end" }}>
              <div className="fld"><span className="lbl">Nova rubrica</span>
                <input value={novaRub.nome} placeholder="ex.: LICENÇA NOJO"
                  onChange={(e) => { setNovaRub({ ...novaRub, nome: e.target.value }); setErroRub(""); }}
                  onKeyDown={(e) => { if (e.key === "Enter") incluirRubrica(); }} /></div>
              <div className="fld"><span className="lbl">Efeito</span>
                <select value={novaRub.efeito} onChange={(e) => setNovaRub({ ...novaRub, efeito: e.target.value as any })}>
                  <option value="abona">Abona o dia</option>
                  <option value="desconta">Desconta o dia</option>
                </select></div>
              <div><button className="btn" onClick={incluirRubrica}><Plus size={14} /> Incluir</button></div>
            </div>
            {erroRub && <div className="banner warn" style={{ marginTop: 12 }}><div>{erroRub}</div></div>}
            <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
              <button className="btn ghost" onClick={() => { const p = rubricasPadrao(); gravarRubricas(p); setErroRub(""); }}>Restaurar padrão CLT</button>
            </div>
            <div className="banner info" style={{ marginTop: 16 }}>
              <Key size={16} color="var(--accent-ink)" />
              <div>Fichas já lançadas continuam apontando para a mesma rubrica — renomear muda só o rótulo. Remover uma rubrica usada em fichas antigas faz o dia voltar a ser devido.</div>
            </div>
          </div>
        )}
        {abaAtual === "geral" && (
          <div className="card">
            <h2>Avançado</h2>
            <p className="lbl" style={{ marginTop: 4 }}>Configurações técnicas · raramente usadas</p>
            <hr className="hr" />
            <details>
              <summary style={{ cursor: "pointer", fontWeight: 600 }}>Chave da API Anthropic (opcional)</summary>
              <p className="lbl" style={{ marginTop: 8 }}>Só necessária para leitura de cartão pela API direta da Anthropic · guardada apenas neste navegador</p>
              <div className="fld" style={{ marginTop: 10 }}>
                <span className="lbl">Chave (sk-ant-...)</span>
                <input type="password" value={cfgKey} onChange={(e) => setCfgKey(e.target.value)} placeholder="sk-ant-api03-..." autoComplete="off" />
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 14, alignItems: "center" }}>
                <button className="btn ghost" onClick={salvarChave}><CheckCircle2 size={14} /> Salvar chave</button>
                <button className="btn ghost" onClick={limparChave}><Trash2 size={14} /> Remover</button>
                {cfgAberto && <span className="chip grn">salva</span>}
              </div>
            </details>
          </div>
        )}
        {abaAtual === "filtros" && <FiltrosArquivosConfig />}
        {abaAtual === "backup" && renderBackup()}
        {abaAtual === "usuarios" && isAdminGeral && <UsuariosAdmin />}
      </div>

    );
  };


  return (
    /*
     * `data-carregando` expõe uma janela que até agora era invisível por fora.
     *
     * A tela aparece assim que `empresas`/`fichas` saem do cache local, mas o
     * `booted` só vira true DEPOIS que a rede responde — e é a resposta da rede
     * que substitui a lista inteira. Um clique que caia nesse meio acerta um
     * elemento que vai ser trocado, e se perde.
     *
     * Isso já derrubava a suíte de forma intermitente: `rascunho-salva` clicava
     * na ficha do Painel durante a troca e o clique sumia. Sem sinal nenhum no
     * DOM, nem o teste nem a pessoa tinham como saber que ainda não era hora.
     *
     * O atributo não corrige a perda do clique — só torna a janela observável.
     * A correção de verdade anda junto com a do `salvarEmpresas`, que desiste
     * em silêncio nessa mesma janela.
     */
    <div className={`cp-app ${tema === "escuro" ? "dark" : ""}`} data-carregando={!booted}>
      {cssTag}
      <div className="shell" style={{ ["--side-w" as any]: sideAberta ? "260px" : "72px" }}>
        {Sidebar}
        <main className="main">
          <div className="main-head">
            <div>
              <h2>{CTX[view]?.[0] || view}</h2>
              <div className="lbl sub">{CTX[view]?.[1] || ""}</div>
            </div>
          </div>
          {/* Vale para qualquer tela: o cadastro é salvo de vários lugares, e a
              falha precisa aparecer onde a pessoa estiver. */}
          {erroCadastro && (
            <p className="reason" data-testid="erro-cadastro" style={{ marginBottom: 12 }}>
              {erroCadastro}
              <button className="btn ghost sm" style={{ marginLeft: 8 }} onClick={() => setErroCadastro("")}>dispensar</button>
            </p>
          )}
          {(view === "painel" || view === "fichas") && renderPainel()}
          {view === "empresas" && renderEmpresas()}
          {view === "lancar" && renderLancar()}
          {view === "fechamento" && renderLancar()}
          {view === "extrato" && renderExtrato()}
          {view === "recibos" && renderRecibos()}
          {view === "dsr" && renderDSR()}
          {view === "config" && renderConfig()}
          {view === "arquivos" && <ArquivosView />}

          <footer className="foot">
            <span>Barth Ribeiro RH</span>
            <span>Toda leitura por IA passa por conferência humana</span>
          </footer>
        </main>
        {confirmar && (
          <div className="modal-bg" onClick={() => setConfirmar(null)}>
            <div className="modal" onClick={(ev) => ev.stopPropagation()}>
              <span className="lbl" style={{ display: "flex", alignItems: "center", gap: 7 }}><AlertTriangle size={13} color="var(--red)" /> Confirmação</span>
              <h3>Tem certeza?</h3>
              <p>{confirmar.msg}</p>
              <div style={{ display: "flex", gap: 10 }}>
                <button className="btn red" onClick={() => { const a = confirmar.acao; setConfirmar(null); a(); }}>Confirmar</button>
                <button className="btn ghost" onClick={() => setConfirmar(null)}>Cancelar</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
