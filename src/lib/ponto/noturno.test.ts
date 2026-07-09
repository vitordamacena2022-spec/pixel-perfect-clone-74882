import { describe, it, expect } from "vitest";
import { noturnoMin } from "./calculo";

// Helper: converte "HH:MM" em minutos desde 00:00.
const t = (hhmm: string): number => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
// Turno noturno (vira a meia-noite): s recebe +1440.
const tCross = (hhmm: string): number => t(hhmm) + 1440;

describe("noturnoMin — faixa noturna 22:00–05:00", () => {
  describe("turnos dentro do mesmo dia (sem virada)", () => {
    it("turno totalmente diurno (08:00–17:00) → 0 min", () => {
      expect(noturnoMin(t("08:00"), t("17:00"))).toBe(0);
    });

    it("turno das 12:00 às 22:00 (encosta no início) → 0 min", () => {
      expect(noturnoMin(t("12:00"), t("22:00"))).toBe(0);
    });

    it("turno das 20:00 às 23:00 → 60 min (22:00–23:00)", () => {
      expect(noturnoMin(t("20:00"), t("23:00"))).toBe(60);
    });

    it("turno das 22:00 às 23:30 → 90 min (integral em faixa)", () => {
      expect(noturnoMin(t("22:00"), t("23:30"))).toBe(90);
    });

    it("madrugada 00:00 às 05:00 → 300 min", () => {
      expect(noturnoMin(t("00:00"), t("05:00"))).toBe(300);
    });

    it("madrugada 03:00 às 07:00 → 120 min (03:00–05:00)", () => {
      expect(noturnoMin(t("03:00"), t("07:00"))).toBe(120);
    });

    it("intervalo 05:00 às 22:00 (fora da faixa) → 0 min", () => {
      expect(noturnoMin(t("05:00"), t("22:00"))).toBe(0);
    });
  });

  describe("turnos que viram a meia-noite", () => {
    it("22:00 → 06:00 do dia seguinte: 22–24 (120) + 00–05 (300) = 420 min", () => {
      expect(noturnoMin(t("22:00"), tCross("06:00"))).toBe(420);
    });

    it("18:00 → 02:00 do dia seguinte: 22–24 (120) + 00–02 (120) = 240 min", () => {
      expect(noturnoMin(t("18:00"), tCross("02:00"))).toBe(240);
    });

    it("23:00 → 04:00 do dia seguinte: 23–24 (60) + 00–04 (240) = 300 min", () => {
      expect(noturnoMin(t("23:00"), tCross("04:00"))).toBe(300);
    });

    it("20:00 → 08:00 do dia seguinte: cobre toda a faixa 22–05 = 420 min", () => {
      expect(noturnoMin(t("20:00"), tCross("08:00"))).toBe(420);
    });

    it("21:30 → 05:30 do dia seguinte: cobre toda a faixa 22–05 = 420 min", () => {
      expect(noturnoMin(t("21:30"), tCross("05:30"))).toBe(420);
    });

    it("00:30 → 03:30 (mesmo intervalo, sem cruzamento) → 180 min", () => {
      expect(noturnoMin(t("00:30"), t("03:30"))).toBe(180);
    });
  });

  describe("bordas exatas", () => {
    it("21:59 → 22:00: 0 min (não entra na faixa)", () => {
      expect(noturnoMin(t("21:59"), t("22:00"))).toBe(0);
    });

    it("21:59 → 22:01: 1 min", () => {
      expect(noturnoMin(t("21:59"), t("22:01"))).toBe(1);
    });

    it("04:59 → 05:00: 1 min", () => {
      expect(noturnoMin(t("04:59"), t("05:00"))).toBe(1);
    });

    it("05:00 → 06:00: 0 min (encosta no fim)", () => {
      expect(noturnoMin(t("05:00"), t("06:00"))).toBe(0);
    });

    it("22:00 → 22:00 (intervalo vazio) → 0 min", () => {
      expect(noturnoMin(t("22:00"), t("22:00"))).toBe(0);
    });
  });

  describe("cenários combinados com horas extras", () => {
    // Jornada normal 08:00–17:00 + extras noturnas em turno "e" (extra)
    it("turno extra 22:00 → 02:00 (dia seguinte): 120 + 120 = 240 min noturnas", () => {
      expect(noturnoMin(t("22:00"), tCross("02:00"))).toBe(240);
    });

    it("hora extra emendada 17:00 → 23:30 → 90 min noturnas (22:00–23:30)", () => {
      expect(noturnoMin(t("17:00"), t("23:30"))).toBe(90);
    });

    it("plantão longo 19:00 → 07:00 (dia seguinte): 12h totais, 420 min noturnas", () => {
      const e = t("19:00"), s = tCross("07:00");
      const worked = s - e;
      expect(worked).toBe(12 * 60);
      expect(noturnoMin(e, s)).toBe(420);
    });

    it("dois turnos no mesmo dia — manhã diurna + extra noturno — somam apenas o noturno", () => {
      const manha = noturnoMin(t("08:00"), t("12:00"));
      const extra = noturnoMin(t("20:00"), tCross("01:00"));
      expect(manha).toBe(0);
      expect(extra).toBe(180); // 22–24 (120) + 00–01 (60)
      expect(manha + extra).toBe(180);
    });

    it("madrugada + tarde: 00:00–05:00 (300) e 13:00–17:00 (0) = 300 min", () => {
      expect(noturnoMin(t("00:00"), t("05:00")) + noturnoMin(t("13:00"), t("17:00"))).toBe(300);
    });
  });
});
