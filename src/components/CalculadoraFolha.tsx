/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { Calculator, RotateCcw } from "lucide-react";
import { calcularFolha, JORNADA_MENSAL_PADRAO } from "@/lib/ponto/folha";
import { fmtHM } from "@/lib/ponto/apuracao-tela";
import { parseSalario } from "@/lib/ponto/repo";
import { CampoDuracao } from "@/components/CampoDuracao";

const brlPrec = (v: any, casas = 2) =>
  (+v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: casas, maximumFractionDigits: casas });
const brl = (v: any) => brlPrec(v, 2);

const vazio = {
  salario: "",
  jornadaMes: String(JORNADA_MENSAL_PADRAO),
  ex50Min: 0,
  ex100Min: 0,
  diasUteis: "22",
  diasDescanso: "4",
};

/**
 * Calculadora avulsa de horas extras e DSR.
 *
 * Serve a pergunta que aparece o tempo todo no balcão — "quanto dá X horas de
 * extra em cima de um salário de Y?" — e que antes exigia cadastrar empresa,
 * cadastrar funcionário e abrir um recibo só para ver o número.
 *
 * Não grava nada e não depende de cadastro: digitou, viu, fechou.
 *
 * As contas vêm de `lib/ponto/folha.ts`, que são as mesmas do recibo, movidas
 * para lá sem mudança. Isso é o que garante que o número daqui e o número do
 * documento assinado não divirjam.
 */
export default function CalculadoraFolha() {
  const [f, setF] = useState<any>(vazio);
  const set = (patch: any) => setF({ ...f, ...patch });

  const salario = parseSalario(f.salario) ?? 0;
  const r = calcularFolha({
    salario,
    jornadaMes: +f.jornadaMes || JORNADA_MENSAL_PADRAO,
    ex50Min: f.ex50Min,
    ex100Min: f.ex100Min,
    diasUteis: +f.diasUteis || 0,
    diasDescanso: +f.diasDescanso || 0,
  });

  const temSalario = salario > 0;

  return (
    <details className="card" data-testid="calc-folha" style={{ marginBottom: 14 }}>
      <summary style={{ cursor: "pointer", fontWeight: 600, display: "flex", alignItems: "center", gap: 8 }}>
        <Calculator size={15} /> Calculadora rápida — horas extras e DSR
      </summary>

      <p className="lbl" style={{ marginTop: 8, textTransform: "none", letterSpacing: 0 }}>
        Só o salário basta · não precisa de empresa nem funcionário cadastrado · nada aqui é gravado
        <br />
        <strong>As horas extras se informam em horas</strong> — a conversão para minutos é automática, e a conta é feita por minuto
      </p>
      <hr className="hr" />

      <div className="grid g3" style={{ alignItems: "end" }}>
        <div className="fld"><span className="lbl">Salário mensal (R$)</span>
          <input className="inp mono" data-testid="calc-salario" value={f.salario} placeholder="2.200,00"
            onChange={(e) => set({ salario: e.target.value })} /></div>
        <div className="fld"><span className="lbl">Jornada mensal (h)</span>
          <input className="inp mono" type="number" data-testid="calc-jornada" value={f.jornadaMes}
            onChange={(e) => set({ jornadaMes: e.target.value })} /></div>
        <div className="fld"><span className="lbl">Valor da hora</span>
          <input className="inp mono" data-testid="calc-hora" value={temSalario ? brlPrec(r.valorHora, 4) : "—"} disabled /></div>
      </div>

      <div className="grid g2" style={{ marginTop: 10, alignItems: "end" }}>
        <div className="fld"><span className="lbl">Horas extras 50%</span>
          <CampoDuracao id="calc-ex50" minutos={f.ex50Min} onChange={(m) => set({ ex50Min: m })} /></div>
        <div className="fld"><span className="lbl">Horas extras 100%</span>
          <CampoDuracao id="calc-ex100" minutos={f.ex100Min} onChange={(m) => set({ ex100Min: m })} /></div>
      </div>

      <div className="grid g2" style={{ marginTop: 10, alignItems: "end" }}>
        <div className="fld"><span className="lbl">Dias úteis do mês</span>
          <input className="inp mono" type="number" data-testid="calc-dias-uteis" value={f.diasUteis}
            onChange={(e) => set({ diasUteis: e.target.value })} /></div>
        <div className="fld"><span className="lbl">Domingos + feriados</span>
          <input className="inp mono" type="number" data-testid="calc-dias-desc" value={f.diasDescanso}
            onChange={(e) => set({ diasDescanso: e.target.value })} /></div>
      </div>

      <hr className="hr" />

      {!temSalario ? (
        <p className="lbl">Informe o salário para ver os valores.</p>
      ) : (
        <table className="ledger" data-testid="calc-resultado"><tbody>
          {/*
           * A hora vem na frente em cada linha, e o minuto entre parênteses: a
           * conta é feita por minuto, mas a conferência é feita em horas, que é
           * como o extra foi informado ao escritório.
           */}
          <tr>
            <td>Extras 50%</td>
            <td className="lbl"><strong>{fmtHM(f.ex50Min)}</strong> ({f.ex50Min} min) × {brlPrec(r.valorMinuto50, 5)} o minuto</td>
            <td className="num" data-testid="calc-v50">{brl(r.valorExtras50)}</td>
          </tr>
          <tr>
            <td>Extras 100%</td>
            <td className="lbl"><strong>{fmtHM(f.ex100Min)}</strong> ({f.ex100Min} min) × {brlPrec(r.valorMinuto100, 5)} o minuto</td>
            <td className="num" data-testid="calc-v100">{brl(r.valorExtras100)}</td>
          </tr>
          <tr>
            <td>DSR sobre extras</td>
            <td className="lbl">({brl(r.totalExtras)} ÷ {f.diasUteis}) × {f.diasDescanso}</td>
            <td className="num" data-testid="calc-dsr">{brl(r.dsrSobreExtras)}</td>
          </tr>
          <tr>
            <td><strong>Total</strong></td>
            <td className="lbl">extras + DSR</td>
            <td className="num" data-testid="calc-total"><strong>{brl(r.total)}</strong></td>
          </tr>
        </tbody></table>
      )}

      <div style={{ marginTop: 12, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <button className="btn ghost sm" onClick={() => setF(vazio)}><RotateCcw size={13} /> Limpar</button>
        {r.dsrProvisorio && (
          /*
           * O sistema marca a fórmula do DSR como provisória desde antes desta
           * tela. Enquanto marcar, dizer isso aqui também — apresentar como
           * definitivo seria mentir sobre a confiança que o próprio sistema tem
           * no número.
           */
          <span className="lbl" style={{ textTransform: "none", letterSpacing: 0 }}>
            DSR pela fórmula provisória do sistema: (extras ÷ dias úteis) × dias de descanso · confira antes de usar em pagamento
          </span>
        )}
      </div>
    </details>
  );
}
