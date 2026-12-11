"use client";

import { useEffect, useState } from "react";
import { DIAGNOSTICO } from "@/lib/constants";

const STEP_MS = 4_500;

export const AnalysisProgress = ({ host }: { host: string }) => {
  const [step, setStep] = useState(0);
  const steps = DIAGNOSTICO.progress;

  useEffect(() => {
    const id = window.setInterval(
      () => setStep((s) => Math.min(s + 1, steps.length - 1)),
      STEP_MS,
    );
    return () => window.clearInterval(id);
  }, [steps.length]);

  return (
    <div
      className="gradient-border mx-auto w-full max-w-xl p-8 text-center"
      aria-busy="true"
    >
      <p className="text-eyebrow mb-3">Analizando {host}</p>
      <p
        className="font-display text-foreground min-h-14 text-xl font-semibold"
        aria-live="polite"
      >
        {steps[step]}
      </p>
      <div
        className="bg-surface mt-6 h-1.5 overflow-hidden rounded-full"
        aria-hidden
      >
        <div className="progress-bar bg-accent h-full w-2/5 rounded-full" />
      </div>
      <ol className="mt-6 flex justify-center gap-1.5" aria-hidden>
        {steps.map((s, i) => (
          <li
            key={s}
            className={`h-1.5 w-6 rounded-full transition-colors ${i <= step ? "bg-accent" : "bg-border"}`}
          />
        ))}
      </ol>
      <p className="text-muted mt-4 text-sm">{DIAGNOSTICO.progressNote}</p>
    </div>
  );
};
