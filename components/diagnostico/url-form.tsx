"use client";

import { useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { DIAGNOSTICO } from "@/lib/constants";
import { TurnstileField } from "@/components/ui/turnstile-field";

const turnstileEnabled = Boolean(
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim(),
);

type UrlFormCopy = {
  inputLabel: string;
  inputPlaceholder: string;
  submit: string;
  submitting: string;
  trust: readonly string[];
};

type UrlFormProps = {
  /** Texts; the general diagnosis's by default. */
  copy?: UrlFormCopy;
  defaultUrl?: string;
  busy: boolean;
  error?: string | null;
  onSubmit: (url: string, turnstileToken?: string) => void;
};

export const UrlForm = ({
  copy = DIAGNOSTICO.hero,
  defaultUrl = "",
  busy,
  error,
  onSubmit,
}: UrlFormProps) => {
  const [url, setUrl] = useState(defaultUrl);
  const [token, setToken] = useState<string | null>(null);
  const waitingForCaptcha = turnstileEnabled && !token;

  return (
    <form
      className="diag-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!url.trim() || busy || waitingForCaptcha) return;
        onSubmit(url, token ?? undefined);
        // Turnstile tokens are single-use.
        setToken(null);
      }}
      noValidate
    >
      <label htmlFor="diagnostico-url" className="diag-label">
        {copy.inputLabel}
      </label>
      <div className="diag-form-row">
        <input
          id="diagnostico-url"
          name="url"
          type="text"
          inputMode="url"
          autoComplete="url"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={copy.inputPlaceholder}
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          disabled={busy}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "diagnostico-url-error" : undefined}
          className="diag-input"
          required
        />
        <button
          type="submit"
          className="diag-submit"
          disabled={busy || !url.trim() || waitingForCaptcha}
        >
          {busy ? copy.submitting : copy.submit}
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          ) : (
            <ArrowRight className="h-4 w-4" aria-hidden />
          )}
        </button>
      </div>

      {error && (
        <p id="diagnostico-url-error" role="alert" className="diag-error">
          {error}
        </p>
      )}

      {turnstileEnabled && !busy && (
        <div className="mt-5 max-w-xs">
          <TurnstileField
            onToken={setToken}
            onExpire={() => setToken(null)}
            onError={() => setToken(null)}
          />
        </div>
      )}

      <ul className="diag-trust">
        {copy.trust.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </form>
  );
};
