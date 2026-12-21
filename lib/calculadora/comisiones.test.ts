import { describe, expect, it } from "vitest";
import {
  COMISIONES_DEFAULTS,
  calcularComisiones,
  formatEuros,
  formatNumber,
  sanitizeComisiones,
} from "./comisiones";

describe("calcularComisiones", () => {
  it("computes the reference 15-room hotel", () => {
    const r = calcularComisiones(COMISIONES_DEFAULTS);
    expect(r.ingresosAnuales).toBeCloseTo(744_600, 0);
    expect(r.comisionesAnuales).toBeCloseTo(75_949.2, 1);
    expect(r.comisionesMensuales).toBeCloseTo(6_329.1, 1);
    expect(r.nochesParaOta).toBeCloseTo(446.76, 2);
    expect(r.ahorroAnual).toBeCloseTo(8_935.2, 1);
  });

  it("saves nothing when direct costs as much as the OTA", () => {
    const r = calcularComisiones({
      ...COMISIONES_DEFAULTS,
      comision: 10,
      costeDirecto: 15,
    });
    expect(r.ahorroAnual).toBe(0);
  });

  it("returns zeros for an empty hotel", () => {
    const r = calcularComisiones({ ...COMISIONES_DEFAULTS, ocupacion: 0 });
    expect(r.comisionesAnuales).toBe(0);
    expect(r.nochesParaOta).toBe(0);
  });
});

describe("sanitizeComisiones", () => {
  it("clamps out-of-range and non-numeric values", () => {
    const s = sanitizeComisiones({
      ...COMISIONES_DEFAULTS,
      habitaciones: -3,
      ocupacion: 140,
      tarifa: Number.NaN,
    });
    expect(s.habitaciones).toBe(1);
    expect(s.ocupacion).toBe(100);
    expect(s.tarifa).toBe(10);
  });

  it("caps the points moved to direct at the OTA share", () => {
    const s = sanitizeComisiones({
      ...COMISIONES_DEFAULTS,
      cuotaOta: 8,
      puntosADirecta: 30,
    });
    expect(s.puntosADirecta).toBe(8);
  });
});

describe("format", () => {
  it("formats euros and numbers in Spanish", () => {
    expect(formatEuros(75_949.2).replace(/\s/g, " ")).toBe("75.949 €");
    expect(formatNumber(446.76)).toBe("447");
  });
});
