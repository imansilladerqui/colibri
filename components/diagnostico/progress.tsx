"use client";

import { useEffect, useState } from "react";
import { DIAGNOSTICO } from "@/lib/constants";

const STEP_MS = 4_500;

export const AnalysisProgress = ({
  host,
  steps = DIAGNOSTICO.progress,
  note = DIAGNOSTICO.progressNote,
}: {
  host: string;
  steps?: readonly string[];
  note?: string;
}) => {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = window.setInterval(
      () => setStep((s) => Math.min(s + 1, steps.length - 1)),
      STEP_MS,
    );
    return () => window.clearInterval(id);
  }, [steps.length]);

  return (
    <div
      className="diag-progress"
      aria-busy="true"
      style={{ "--p": step / (steps.length - 1) } as React.CSSProperties}
    >
      <p className="plumas-eyebrow">Analizando {host}</p>
      <p className="diag-progress-step" aria-live="polite">
        <span key={step}>{steps[step]}</span>
      </p>
      <div className="diag-progress-track" aria-hidden>
        <span className="diag-progress-line" />
        <ol>
          {steps.map((s, i) => (
            <li key={s} data-done={i <= step} />
          ))}
        </ol>
      </div>
      <p className="diag-note">{note}</p>
    </div>
  );
};
