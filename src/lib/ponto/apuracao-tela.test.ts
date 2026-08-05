import { describe, it, expect } from "vitest";
import { calcDia, parseTime, noturnoMin, fmtHM } from "./apuracao-tela";
import { setRubricasGlobais } from "./calculo";

/*
 * Golden master da apuração que roda de verdade.
 *
 * Não é um teste de "está certo" — é um teste de "não mudou". A regra CLT deste
 * sistema é decisão travada; o que este arquivo protege é o número que o
 * escritório já apurou e imprimiu.
 *
 * A matriz abaixo é determinística e cobre as combinações que existem numa
 * ficha real. Qualquer mexida em `calcDia` — inclusive a ocorrência por período
 * que ainda vai entrar — tem de reproduzir este retrato campo a campo para os
 * dias que não usam o recurso novo. Diferença aqui é regressão, por definição.
 */

const JORNADA = { sem: 8, sex: 8, sab: 4, tol: 10, confirmada: true };
const par = (a: string, b: string) => [a, b];

// Um dia por linha, com nome, para o retrato ser legível quando quebrar.
const CASOS: { nome: string; dia: any; wd: number; feriado?: boolean; diarias?: boolean; tol?: number }[] = [
  { nome: "dia cheio de semana", dia: { m: par("08:00", "12:00"), t: par("13:00", "17:00") }, wd: 3 },
  { nome: "dia vazio de semana", dia: {}, wd: 3 },
  { nome: "domingo trabalhado", dia: { m: par("08:00", "12:00") }, wd: 0 },
  { nome: "sabado com meia jornada", dia: { m: par("08:00", "12:00") }, wd: 6 },
  { nome: "sabado vazio", dia: {}, wd: 6 },
  { nome: "sexta cheia", dia: { m: par("08:00", "12:00"), t: par("13:00", "17:00") }, wd: 5 },
  { nome: "feriado trabalhado", dia: { m: par("08:00", "12:00") }, wd: 3, feriado: true },
  { nome: "par incompleto", dia: { m: par("08:00", "") }, wd: 3 },
  { nome: "par invertido — vira a meia-noite", dia: { m: par("22:00", "02:00") }, wd: 3 },
  { nome: "noturno inteiro", dia: { m: par("22:00", "06:00") }, wd: 3 },
  { nome: "noturno parcial no fim do dia", dia: { m: par("18:00", "23:00") }, wd: 3 },
  { nome: "par de duracao zero — suspeito", dia: { m: par("08:00", "08:00") }, wd: 3 },
  { nome: "par de 17h — suspeito", dia: { m: par("05:00", "22:30") }, wd: 3 },
  { nome: "tres periodos", dia: { m: par("08:00", "12:00"), t: par("13:00", "17:00"), e: par("18:00", "20:00") }, wd: 3 },
  { nome: "dentro da tolerancia", dia: { m: par("08:00", "12:00"), t: par("13:00", "16:55") }, wd: 3 },
  { nome: "fora da tolerancia", dia: { m: par("08:00", "12:00"), t: par("13:00", "16:40") }, wd: 3 },
  { nome: "tolerancia zero", dia: { m: par("08:00", "12:00"), t: par("13:00", "16:55") }, wd: 3, tol: 0 },
  { nome: "FALTA — desconta, dia segue devido", dia: { oc: "FALTA (injustificada)" }, wd: 3 },
  { nome: "ATESTADO — abona", dia: { oc: "ATESTADO" }, wd: 3 },
  { nome: "FERIAS — abona", dia: { oc: "FÉRIAS" }, wd: 3 },
  { nome: "NAO ADMITIDO com trabalho no mesmo dia", dia: { oc: "NÃO ADMITIDO", t: par("13:30", "19:00") }, wd: 3 },
  { nome: "diarias — dia vazio nao gera falta", dia: {}, wd: 3, diarias: true },
  { nome: "diarias — dia com marcacao conta normal", dia: { m: par("08:00", "12:00") }, wd: 3, diarias: true },
  { nome: "diarias — dia vazio com ocorrencia segue a ocorrencia", dia: { oc: "FALTA (injustificada)" }, wd: 3, diarias: true },
  { nome: "hora em 3 digitos", dia: { m: par("800", "1200") }, wd: 3 },
  { nome: "hora impossivel — nao conta", dia: { m: par("25:00", "27:00") }, wd: 3 },
  { nome: "hora so com a hora cheia", dia: { m: par("8", "12") }, wd: 3 },
];

describe("golden master — a apuração de hoje, campo a campo", () => {
  it("o retrato não mudou", () => {
    setRubricasGlobais(null);
    const retrato = CASOS.map((c) => {
      const r = calcDia(c.dia, c.wd, !!c.feriado, JORNADA, c.tol ?? JORNADA.tol, c.diarias);
      return `${c.nome} | w=${r.worked} p=${r.prev} s=${r.saldo} inc=${r.incompleto} vir=${r.virada} sus=${r.suspeito} nt=${r.noturno}`;
    });
    expect(retrato).toMatchInlineSnapshot(`
      [
        "dia cheio de semana | w=480 p=480 s=0 inc=false vir=false sus=false nt=0",
        "dia vazio de semana | w=0 p=480 s=-480 inc=false vir=false sus=false nt=0",
        "domingo trabalhado | w=240 p=0 s=240 inc=false vir=false sus=false nt=0",
        "sabado com meia jornada | w=240 p=240 s=0 inc=false vir=false sus=false nt=0",
        "sabado vazio | w=0 p=240 s=-240 inc=false vir=false sus=false nt=0",
        "sexta cheia | w=480 p=480 s=0 inc=false vir=false sus=false nt=0",
        "feriado trabalhado | w=240 p=0 s=240 inc=false vir=false sus=false nt=0",
        "par incompleto | w=0 p=480 s=-480 inc=true vir=false sus=false nt=0",
        "par invertido — vira a meia-noite | w=240 p=480 s=-240 inc=false vir=true sus=false nt=240",
        "noturno inteiro | w=480 p=480 s=0 inc=false vir=true sus=false nt=420",
        "noturno parcial no fim do dia | w=300 p=480 s=-180 inc=false vir=false sus=false nt=60",
        "par de duracao zero — suspeito | w=0 p=480 s=-480 inc=false vir=false sus=true nt=0",
        "par de 17h — suspeito | w=0 p=480 s=-480 inc=false vir=false sus=true nt=0",
        "tres periodos | w=600 p=480 s=120 inc=false vir=false sus=false nt=0",
        "dentro da tolerancia | w=475 p=480 s=0 inc=false vir=false sus=false nt=0",
        "fora da tolerancia | w=460 p=480 s=-20 inc=false vir=false sus=false nt=0",
        "tolerancia zero | w=475 p=480 s=-5 inc=false vir=false sus=false nt=0",
        "FALTA — desconta, dia segue devido | w=0 p=480 s=-480 inc=false vir=false sus=false nt=0",
        "ATESTADO — abona | w=0 p=0 s=0 inc=false vir=false sus=false nt=0",
        "FERIAS — abona | w=0 p=0 s=0 inc=false vir=false sus=false nt=0",
        "NAO ADMITIDO com trabalho no mesmo dia | w=330 p=0 s=330 inc=false vir=false sus=false nt=0",
        "diarias — dia vazio nao gera falta | w=0 p=0 s=0 inc=false vir=false sus=false nt=0",
        "diarias — dia com marcacao conta normal | w=240 p=480 s=-240 inc=false vir=false sus=false nt=0",
        "diarias — dia vazio com ocorrencia segue a ocorrencia | w=0 p=480 s=-480 inc=false vir=false sus=false nt=0",
        "hora em 3 digitos | w=240 p=480 s=-240 inc=false vir=false sus=false nt=0",
        "hora impossivel — nao conta | w=0 p=480 s=-480 inc=false vir=false sus=false nt=0",
        "hora so com a hora cheia | w=240 p=480 s=-240 inc=false vir=false sus=false nt=0",
      ]
    `);
  });

  /*
   * A linha "NÃO ADMITIDO com trabalho no mesmo dia" acima é o defeito que o F1
   * quer corrigir: 5h30 trabalhadas viram +5h30 de saldo, ou seja, hora extra,
   * quando deveriam ser hora normal. Está no retrato de propósito — quando o F1
   * entrar, ESTA linha muda e todas as outras não. É assim que se separa a
   * correção pretendida de um estrago acidental.
   */
  it("o caso que o F1 vai mudar está isolado e nomeado", () => {
    const r = calcDia({ oc: "NÃO ADMITIDO", t: par("13:30", "19:00") }, 3, false, JORNADA, 10);
    expect(r.worked).toBe(330);
    expect(r.prev, "hoje o dia inteiro é abonado, e o trabalhado vira extra").toBe(0);
  });
});

describe("peças da apuração", () => {
  it("parseTime da tela aceita o que a célula deixa digitar", () => {
    expect(parseTime("08:00")).toBe(480);
    expect(parseTime("800")).toBe(480);
    expect(parseTime("8")).toBe(480);
    expect(parseTime("8:")).toBe(480);
    expect(parseTime("25:00")).toBeNull();
    expect(parseTime("")).toBeNull();
  });

  it("noturnoMin cobre as três janelas de 22h–05h", () => {
    expect(noturnoMin(22 * 60, 24 * 60)).toBe(120);          // 22h → meia-noite
    expect(noturnoMin(22 * 60, 30 * 60)).toBe(420);          // 22h → 06h do dia seguinte
    expect(noturnoMin(8 * 60, 17 * 60)).toBe(0);             // dia inteiro fora da faixa
    expect(noturnoMin(0, 5 * 60)).toBe(300);                 // madrugada até 05h
  });

  it("fmtHM assina o saldo", () => {
    expect(fmtHM(330)).toBe("5:30");
    expect(fmtHM(330, true)).toBe("+5:30");
    expect(fmtHM(-330, true)).toBe("-5:30");
    expect(fmtHM(0, true)).toBe("0:00");
  });
});
