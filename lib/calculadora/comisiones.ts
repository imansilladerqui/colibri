/**
 * Commission-leak calculator for small hotels (/hoteles/comisiones).
 * Pure functions: everything runs in the browser, nothing is sent anywhere.
 */

export type ComisionesInput = {
  /** Number of rooms. */
  habitaciones: number;
  /** Average nightly rate, in euros. */
  tarifa: number;
  /** Yearly occupancy, 0–100. */
  ocupacion: number;
  /** Share of bookings coming through OTAs (Booking, Expedia…), 0–100. */
  cuotaOta: number;
  /** Average OTA commission, 0–100. */
  comision: number;
  /** Cost of a direct booking (payment fees, ads), 0–100. */
  costeDirecto: number;
  /** OTA share points moved to direct booking, 0–cuotaOta. */
  puntosADirecta: number;
};

export type ComisionesResult = {
  ingresosAnuales: number;
  comisionesAnuales: number;
  comisionesMensuales: number;
  /** Nights a year whose whole revenue goes to OTA commissions. */
  nochesParaOta: number;
  /** Yearly saving if `puntosADirecta` points move from OTA to direct. */
  ahorroAnual: number;
};

export const COMISIONES_DEFAULTS: ComisionesInput = {
  habitaciones: 15,
  tarifa: 170,
  ocupacion: 80,
  cuotaOta: 60,
  comision: 17,
  costeDirecto: 5,
  puntosADirecta: 10,
};

/** Bounds of each input, shared by the form and the calculation. */
export const COMISIONES_LIMITS: Record<
  keyof ComisionesInput,
  { min: number; max: number; step: number }
> = {
  habitaciones: { min: 1, max: 500, step: 1 },
  tarifa: { min: 10, max: 2000, step: 5 },
  ocupacion: { min: 0, max: 100, step: 1 },
  cuotaOta: { min: 0, max: 100, step: 1 },
  comision: { min: 0, max: 40, step: 0.5 },
  costeDirecto: { min: 0, max: 40, step: 0.5 },
  puntosADirecta: { min: 0, max: 100, step: 1 },
};

/**
 * Portals the visitor can pick. The commission is only a starting point
 * (usual base rate before visibility programmes); the visitor can change it.
 * `target` is how the results name who gets the money.
 */
export const PORTALES = [
  { id: "booking", label: "Booking", target: "Booking", comision: 17 },
  { id: "expedia", label: "Expedia", target: "Expedia", comision: 18 },
  { id: "airbnb", label: "Airbnb", target: "Airbnb", comision: 15.5 },
  {
    id: "varios",
    label: "Varios portales",
    target: "los portales",
    comision: 17,
  },
] as const;

export type PortalId = (typeof PORTALES)[number]["id"];

export const findPortal = (id: string) =>
  PORTALES.find((p) => p.id === id) ?? PORTALES[0];

const DAYS_PER_YEAR = 365;

const clamp = (value: number, min: number, max: number) =>
  Number.isFinite(value) ? Math.min(Math.max(value, min), max) : min;

/** Clamps every field to its limits; points moved can't exceed the OTA share. */
export const sanitizeComisiones = (input: ComisionesInput): ComisionesInput => {
  const out = { ...input };
  for (const key of Object.keys(
    COMISIONES_LIMITS,
  ) as (keyof ComisionesInput)[]) {
    const { min, max } = COMISIONES_LIMITS[key];
    out[key] = clamp(input[key], min, max);
  }
  out.puntosADirecta = Math.min(out.puntosADirecta, out.cuotaOta);
  return out;
};

export const calcularComisiones = (raw: ComisionesInput): ComisionesResult => {
  const i = sanitizeComisiones(raw);
  const ingresosAnuales =
    i.habitaciones * DAYS_PER_YEAR * (i.ocupacion / 100) * i.tarifa;
  const comisionesAnuales =
    ingresosAnuales * (i.cuotaOta / 100) * (i.comision / 100);
  // Moving bookings to direct only saves the gap between both costs.
  const margen = Math.max(i.comision - i.costeDirecto, 0) / 100;
  const ahorroAnual = ingresosAnuales * (i.puntosADirecta / 100) * margen;

  return {
    ingresosAnuales,
    comisionesAnuales,
    comisionesMensuales: comisionesAnuales / 12,
    nochesParaOta: i.tarifa > 0 ? comisionesAnuales / i.tarifa : 0,
    ahorroAnual,
  };
};

const EUROS = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
  // es-ES skips the thousands dot on 4-digit numbers ("8935 €"); keep it.
  useGrouping: "always",
});

const NUMBER = new Intl.NumberFormat("es-ES", {
  maximumFractionDigits: 0,
  useGrouping: "always",
});

export const formatEuros = (value: number) => EUROS.format(Math.round(value));

export const formatNumber = (value: number) => NUMBER.format(Math.round(value));
