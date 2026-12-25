"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, Loader2, Lock } from "lucide-react";
import { requestFullReport } from "@/app/actions/diagnostico";
import {
  trackLeadError,
  trackLeadFormStart,
  trackLeadSubmit,
  trackLeadSuccess,
} from "@/lib/analytics/gtm";
import { DIAGNOSTICO } from "@/lib/constants";
import type { Issue, LeadError } from "@/lib/diagnostico/types";
import { TurnstileField } from "@/components/ui/turnstile-field";

const turnstileEnabled = Boolean(
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim(),
);

type LeadGateProps = {
  url: string;
  overall: number;
  hiddenIssues: number;
  onUnlocked: (issues: Issue[]) => void;
};

export const LeadGate = ({
  url,
  overall,
  hiddenIssues,
  onUnlocked,
}: LeadGateProps) => {
  const copy = DIAGNOSTICO.gate;
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [consent, setConsent] = useState(false);
  const [company, setCompany] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<LeadError | null>(null);
  const startedAt = useRef(0);
  const startTracked = useRef(false);

  useLayoutEffect(() => {
    startedAt.current = Date.now();
  }, []);

  const onFirstInput = () => {
    if (startTracked.current) return;
    startTracked.current = true;
    trackLeadFormStart();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consent) {
      setError("consent");
      return;
    }
    if (turnstileEnabled && !token) {
      setError("captcha_failed");
      return;
    }

    setSending(true);
    setError(null);
    trackLeadSubmit();

    const result = await requestFullReport({
      url,
      email,
      name,
      consent,
      company,
      formStartedAt: startedAt.current,
      turnstileToken: token ?? undefined,
    });

    setSending(false);
    setToken(null);

    if (result.ok) {
      trackLeadSuccess(overall);
      onUnlocked(result.issues);
      return;
    }
    trackLeadError(result.error);
    setError(result.error);
  };

  return (
    <div className="diag-gate">
      <div className="diag-gate-head">
        <Lock className="diag-gate-lock" aria-hidden />
        <div>
          <h3 className="diag-gate-title">
            {hiddenIssues > 0
              ? DIAGNOSTICO.results.lockedTitle(hiddenIssues)
              : copy.title}
          </h3>
          <p className="diag-sub">{copy.subtitle}</p>
        </div>
      </div>

      <form onSubmit={submit} className="diag-gate-form" noValidate>
        <div className="diag-field">
          <label htmlFor="lead-email">{copy.emailLabel}</label>
          <input
            id="lead-email"
            type="email"
            autoComplete="email"
            placeholder={copy.emailPlaceholder}
            value={email}
            onChange={(e) => {
              onFirstInput();
              setEmail(e.target.value);
            }}
            aria-invalid={error === "invalid"}
            aria-describedby={error === "invalid" ? "lead-error" : undefined}
            required
            disabled={sending}
          />
        </div>
        <div className="diag-field">
          <label htmlFor="lead-name">{copy.nameLabel}</label>
          <input
            id="lead-name"
            autoComplete="given-name"
            placeholder={copy.namePlaceholder}
            value={name}
            onChange={(e) => {
              onFirstInput();
              setName(e.target.value);
            }}
            disabled={sending}
          />
        </div>

        {/* Honeypot: hidden from people and assistive tech. */}
        <div
          className="absolute -left-[9999px] h-0 w-0 overflow-hidden"
          aria-hidden
        >
          <label htmlFor="lead-company">Empresa</label>
          <input
            id="lead-company"
            tabIndex={-1}
            autoComplete="off"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
          />
        </div>

        <label className="diag-consent">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="accent-accent mt-1 h-4 w-4 shrink-0"
            disabled={sending}
          />
          <span>{copy.consent}</span>
        </label>

        {turnstileEnabled && (
          <div className="diag-wide">
            <TurnstileField
              onToken={setToken}
              onExpire={() => setToken(null)}
              onError={() => setToken(null)}
            />
          </div>
        )}

        {error && (
          <p id="lead-error" role="alert" className="diag-error diag-wide">
            {copy.errors[error]}
          </p>
        )}

        <div className="diag-wide">
          <button type="submit" className="diag-submit" disabled={sending}>
            {sending ? copy.submitting : copy.submit}
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <ArrowRight className="h-4 w-4" aria-hidden />
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
