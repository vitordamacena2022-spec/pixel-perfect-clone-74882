/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useRef } from "react";
import { digitarDuracao, minutosDeDuracao } from "@/lib/ponto/calculo";
import { fmtHM } from "@/lib/ponto/apuracao-tela";

/**
 * Campo de duração com as duas unidades ao mesmo tempo.
 *
 * O recibo calcula por minuto — o valor do minuto é a base de toda a conta de
 * extras — mas ninguém avisa o escritório em minutos. O aviso chega como "doze
 * e meia de extra", e a conversão ficava na cabeça de quem digita, com o
 * salário do outro lado. É um lugar caro para errar por um zero.
 *
 * Os dois campos editam o mesmo número: digitar em qualquer um atualiza o
 * outro. O de minutos continua existindo porque é ele que a ficha preenche
 * sozinha, e porque é ele que aparece na conta do recibo.
 *
 * Mora em arquivo próprio porque a calculadora avulsa também o usa, e importá-lo
 * de dentro do PontoApp criaria um ciclo entre os dois.
 */
export function CampoDuracao({ minutos, onChange, id }: { minutos: any; onChange: (min: number) => void; id?: string }) {
  const min = Math.max(0, Math.round(+minutos || 0));
  const [txt, setTxt] = useState(() => fmtHM(min));
  // Espelha o último valor que ESTE campo produziu, para distinguir "mudou por
  // fora" (a ficha preencheu) de "mudou porque eu digitei" — sem isso o texto
  // em edição era reescrito a cada tecla.
  const espelho = useRef(min);

  useEffect(() => {
    if (min === espelho.current) return;
    espelho.current = min;
    setTxt(fmtHM(min));
  }, [min]);

  const digitouHoras = (v: string) => {
    const limpo = digitarDuracao(v);
    setTxt(limpo);
    const m = minutosDeDuracao(limpo);
    if (m === null) return; // texto ainda incompleto; o blur resolve
    espelho.current = m;
    onChange(m);
  };

  const digitouMinutos = (v: string) => {
    const m = Math.max(0, Math.round(+v || 0));
    espelho.current = m;
    setTxt(fmtHM(m));
    onChange(m);
  };

  const rotulo: React.CSSProperties = {
    textTransform: "none", letterSpacing: 0, opacity: 0.75, fontSize: 11, marginTop: 3, display: "block",
  };

  return (
    <div>
      <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
        {/*
         * As HORAS vêm primeiro e ocupam mais espaço de propósito: o escritório
         * é avisado em horas, quase nunca em minutos. O campo de minutos é o que
         * a conta usa e o que a ficha preenche sozinha, mas não é por onde a
         * pessoa entra.
         */}
        <div style={{ flex: 1.15 }}>
          <input className="mono" style={{ width: "100%" }} value={txt} placeholder="10:00"
            aria-label="horas e minutos" data-testid={id && `${id}-hm`}
            onChange={(e) => digitouHoras(e.target.value)}
            onFocus={(e) => e.currentTarget.select()}
            onBlur={() => setTxt(fmtHM(espelho.current))} />
          <span className="lbl" style={rotulo}>horas</span>
        </div>

        <span className="lbl" style={{ textTransform: "none", letterSpacing: 0, opacity: 0.6, paddingTop: 10 }}>=</span>

        <div style={{ flex: 0.85 }}>
          <input className="mono" style={{ width: "100%" }} type="number" step="1" min={0} value={min}
            aria-label="minutos" data-testid={id && `${id}-min`}
            onChange={(e) => digitouMinutos(e.target.value)}
            onFocus={(e) => e.currentTarget.select()} />
          <span className="lbl" style={rotulo}>minutos</span>
        </div>
      </div>

      <span className="lbl" style={{ textTransform: "none", letterSpacing: 0, opacity: 0.7, fontSize: 11, display: "block", marginTop: 6 }}>
        Digite em horas: <strong>10:00</strong> · <strong>10h30</strong> · <strong>10,5</strong> — os minutos aparecem sozinhos
      </span>
    </div>
  );
}

export default CampoDuracao;
