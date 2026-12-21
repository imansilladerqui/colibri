"use client";

import { useCallback, useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { CAPTCHA, DIAGNOSTICO } from "@/lib/constants";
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
  // Clicked before the invisible check finished: send as soon as it does.
  const [pending, setPending] = useState(false);
  const [captchaDown, setCaptchaDown] = useState(false);
  // Remounts the widget to try the check again.
  const [widgetKey, setWidgetKey] = useState(0);
  const waitingForCaptcha = turnstileEnabled && !token;

  const send = useCallback(
    (captcha?: string) => {
      onSubmit(url, captcha);
      setPending(false);
      // Turnstile tokens are single-use.
      setToken(null);
    },
    [onSubmit, url],
  );

  const onUnavailable = useCallback(() => {
    setCaptchaDown(true);
    setPending(false);
  }, []);

  const shownError = captchaDown ? CAPTCHA.unavailable : error;
  const waiting = pending && waitingForCaptcha;

  return (
    <form
      className="diag-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!url.trim() || busy) return;
        if (!waitingForCaptcha) return send(token ?? undefined);
        if (captchaDown) {
          setCaptchaDown(false);
          setWidgetKey((k) => k + 1);
        }
        setPending(true);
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
          aria-invalid={Boolean(shownError)}
          aria-describedby={shownError ? "diagnostico-url-error" : undefined}
          className="diag-input"
          required
        />
        <button
          type="submit"
          className="diag-submit"
          disabled={busy || waiting || !url.trim()}
        >
          {busy ? copy.submitting : waiting ? CAPTCHA.checking : copy.submit}
          {busy || waiting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          ) : (
            <ArrowRight className="h-4 w-4" aria-hidden />
          )}
        </button>
      </div>

      {shownError && (
        <p id="diagnostico-url-error" role="alert" className="diag-error">
          {shownError}
        </p>
      )}

      {turnstileEnabled && !busy && (
        <div className="mt-5 max-w-xs">
          <TurnstileField
            key={widgetKey}
            onToken={(t) => {
              setCaptchaDown(false);
              // Clicked while the check was running: send right away.
              if (pending) send(t);
              else setToken(t);
            }}
            onExpire={() => setToken(null)}
            onError={() => setToken(null)}
            onUnavailable={onUnavailable}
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
