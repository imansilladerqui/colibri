"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CALCULADORA_COMISIONES as C } from "@/lib/constants";
import {
  COMISIONES_DEFAULTS,
  COMISIONES_LIMITS,
  type ComisionesInput,
  PORTALES,
  type PortalId,
  calcularComisiones,
  findPortal,
  formatEuros,
  formatNumber,
  sanitizeComisiones,
} from "@/lib/calculadora/comisiones";
import {
  trackCalculatorLeadError,
  trackCalculatorLeadStart,
  trackCalculatorLeadSuccess,
  trackCalculatorResult,
  trackCalculatorStart,
} from "@/lib/analytics/gtm";
import { cn } from "@/lib/utils";
import { requestCalculoReal } from "@/app/actions/calculadora";
import { HotelLeadForm } from "@/components/hoteles/hotel-lead-form";

type FieldKey = keyof typeof C.fields;

const FIELD_KEYS = Object.keys(C.fields) as FieldKey[];

/** Wait for the visitor to stop typing before reporting the result. */
const RESULT_DEBOUNCE_MS = 1500;

export const CalculadoraComisiones = () => {
  const [portalId, setPortalId] = useState<PortalId>(PORTALES[0].id);
  // Raw strings so a field can be empty while typing.
  const [values, setValues] = useState<Record<FieldKey, string>>(
    () =>
      Object.fromEntries(
        FIELD_KEYS.map((k) => [k, String(COMISIONES_DEFAULTS[k])]),
      ) as Record<FieldKey, string>,
  );
  const [puntos, setPuntos] = useState(COMISIONES_DEFAULTS.puntosADirecta);
  const touched = useRef(false);
  const portal = findPortal(portalId);

  const input: ComisionesInput = useMemo(
    () =>
      sanitizeComisiones({
        ...(Object.fromEntries(
          FIELD_KEYS.map((k) => [k, Number(values[k].replace(",", "."))]),
        ) as Omit<ComisionesInput, "puntosADirecta">),
        puntosADirecta: puntos,
      }),
    [values, puntos],
  );
  const result = useMemo(() => calcularComisiones(input), [input]);

  /** The typed number lies outside the field's limits (it gets clamped). */
  const outOfRange = (key: FieldKey) => {
    const raw = values[key].trim();
    if (raw === "") return false;
    const n = Number(raw.replace(",", "."));
    const { min, max } = COMISIONES_LIMITS[key];
    return Number.isFinite(n) && (n < min || n > max);
  };

  const markTouched = () => {
    if (touched.current) return;
    touched.current = true;
    trackCalculatorStart();
  };

  useEffect(() => {
    if (!touched.current) return;
    const id = window.setTimeout(
      () =>
        trackCalculatorResult({
          portal: portalId,
          rooms: input.habitaciones,
          otaShare: input.cuotaOta,
          yearlyCommission: result.comisionesAnuales,
        }),
      RESULT_DEBOUNCE_MS,
    );
    return () => window.clearTimeout(id);
  }, [portalId, input, result.comisionesAnuales]);

  const choosePortal = (id: PortalId) => {
    markTouched();
    setPortalId(id);
    // Each portal brings its usual commission; the visitor can still edit it.
    setValues((v) => ({ ...v, comision: String(findPortal(id).comision) }));
  };

  return (
    <div className="calc">
      <fieldset className="calc-portals">
        <legend className="diag-label">{C.portalLabel}</legend>
        <div className="calc-portal-list">
          {PORTALES.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={p.id === portalId}
              className={cn("calc-portal", p.id === portalId && "is-active")}
              onClick={() => choosePortal(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <p className="calc-hint">{C.portalHint}</p>
      </fieldset>

      <form className="calc-form" onSubmit={(e) => e.preventDefault()}>
        {FIELD_KEYS.map((key) => {
          const field = C.fields[key];
          const { min, max, step } = COMISIONES_LIMITS[key];
          return (
            <div key={key} className="diag-field calc-field">
              <label htmlFor={`calc-${key}`}>{field.label()}</label>
              <div className="calc-input">
                <input
                  id={`calc-${key}`}
                  type="number"
                  inputMode="decimal"
                  min={min}
                  max={max}
                  step={step}
                  value={values[key]}
                  aria-invalid={outOfRange(key) || undefined}
                  aria-describedby={
                    outOfRange(key) ? `calc-${key}-range` : undefined
                  }
                  onChange={(e) => {
                    markTouched();
                    setValues((v) => ({ ...v, [key]: e.target.value }));
                  }}
                  onBlur={() =>
                    // Snap to what the calculation actually uses (e.g. 150 % → 100 %).
                    setValues((v) => ({ ...v, [key]: String(input[key]) }))
                  }
                />
                {field.suffix && <span aria-hidden>{field.suffix}</span>}
              </div>
              {outOfRange(key) ? (
                <p
                  id={`calc-${key}-range`}
                  className="calc-hint calc-range-warn"
                >
                  {C.outOfRange(min, max, field.suffix)}
                </p>
              ) : (
                "hint" in field && <p className="calc-hint">{field.hint}</p>
              )}
            </div>
          );
        })}
      </form>

      <div className="calc-results" aria-live="polite">
        <div>
          <p className="diag-label">{C.results.yearly(portal.target)}</p>
          <p className="calc-big" data-testid="calc-yearly">
            {formatEuros(result.comisionesAnuales)}
          </p>
          <p className="calc-monthly">
            {C.results.monthly}: {formatEuros(result.comisionesMensuales)}
          </p>
          <p className="calc-nights">
            {C.results.nights(
              formatNumber(result.nochesParaOta),
              portal.target,
            )}
          </p>
          <p className="calc-hint">
            {C.results.revenue(formatEuros(result.ingresosAnuales))}
          </p>
        </div>

        <div className="calc-saving">
          <label className="diag-label" htmlFor="calc-puntos">
            {C.results.sliderLabel(portal.target)}: {input.puntosADirecta}
          </label>
          <input
            id="calc-puntos"
            type="range"
            className="calc-range"
            min={0}
            max={Math.max(input.cuotaOta, 1)}
            step={1}
            value={input.puntosADirecta}
            onChange={(e) => {
              markTouched();
              setPuntos(Number(e.target.value));
            }}
          />
          <p className="calc-saving-text">
            {C.results.saving(input.puntosADirecta)}{" "}
            <strong data-testid="calc-saving">
              {formatEuros(result.ahorroAnual)}
            </strong>{" "}
            {C.results.savingSuffix}
          </p>
        </div>
      </div>

      <HotelLeadForm
        copy={C.lead}
        send={(fields) =>
          requestCalculoReal({ ...fields, portal: portalId, input })
        }
        onStart={trackCalculatorLeadStart}
        onSuccess={() =>
          trackCalculatorLeadSuccess({
            portal: portalId,
            yearlyCommission: result.comisionesAnuales,
          })
        }
        onError={trackCalculatorLeadError}
        footer={<p className="diag-note">{C.disclaimer}</p>}
      />
    </div>
  );
};
