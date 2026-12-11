"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Loader2, Lock } from "lucide-react";
import { requestFullReport } from "@/app/actions/diagnostico";
import {
  trackLeadError,
  trackLeadFormStart,
  trackLeadSubmit,
  trackLeadSuccess,
} from "@/lib/analytics/gtm";
import { DIAGNOSTICO } from "@/lib/constants";
import type { Issue, LeadError } from "@/lib/diagnostico/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
    <div className="gradient-border p-6 md:p-8">
      <div className="mb-6 flex items-start gap-4">
        <span className="bg-accent/10 text-accent flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
          <Lock className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <h3 className="font-display text-foreground text-xl font-semibold md:text-2xl">
            {hiddenIssues > 0
              ? DIAGNOSTICO.results.lockedTitle(hiddenIssues)
              : copy.title}
          </h3>
          <p className="text-muted mt-1 text-sm md:text-base">
            {copy.subtitle}
          </p>
        </div>
      </div>

      <form onSubmit={submit} className="grid gap-4 md:grid-cols-2" noValidate>
        <div className="grid gap-2">
          <Label htmlFor="lead-email">{copy.emailLabel}</Label>
          <Input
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
            required
            disabled={sending}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="lead-name">{copy.nameLabel}</Label>
          <Input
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

        <label className="text-muted flex items-start gap-3 text-sm md:col-span-2">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="accent-accent mt-0.5 h-4 w-4 shrink-0"
            disabled={sending}
          />
          <span>{copy.consent}</span>
        </label>

        {turnstileEnabled && (
          <div className="md:col-span-2">
            <TurnstileField
              onToken={setToken}
              onExpire={() => setToken(null)}
              onError={() => setToken(null)}
            />
          </div>
        )}

        {error && (
          <p role="alert" className="text-bad text-sm md:col-span-2">
            {copy.errors[error]}
          </p>
        )}

        <div className="md:col-span-2">
          <Button
            type="submit"
            size="lg"
            className="w-full md:w-auto"
            disabled={sending}
          >
            {sending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                {copy.submitting}
              </>
            ) : (
              copy.submit
            )}
          </Button>
        </div>
      </form>
    </div>
  );
};
