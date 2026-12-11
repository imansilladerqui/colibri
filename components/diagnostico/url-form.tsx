"use client";

import { useState } from "react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { DIAGNOSTICO } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TurnstileField } from "@/components/ui/turnstile-field";

const turnstileEnabled = Boolean(
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim(),
);

type UrlFormProps = {
  defaultUrl?: string;
  busy: boolean;
  error?: string | null;
  onSubmit: (url: string, turnstileToken?: string) => void;
};

export const UrlForm = ({
  defaultUrl = "",
  busy,
  error,
  onSubmit,
}: UrlFormProps) => {
  const [url, setUrl] = useState(defaultUrl);
  const [token, setToken] = useState<string | null>(null);
  const copy = DIAGNOSTICO.hero;
  const waitingForCaptcha = turnstileEnabled && !token;

  return (
    <form
      className="mx-auto w-full max-w-xl"
      onSubmit={(e) => {
        e.preventDefault();
        if (!url.trim() || busy || waitingForCaptcha) return;
        onSubmit(url, token ?? undefined);
        // Turnstile tokens are single-use.
        setToken(null);
      }}
      noValidate
    >
      <label htmlFor="diagnostico-url" className="sr-only">
        {copy.inputLabel}
      </label>
      <div className="glass-card flex flex-col gap-2 rounded-3xl p-2 sm:flex-row sm:rounded-full">
        <Input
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
          className="h-12 border-0 bg-transparent text-base shadow-none focus-visible:ring-0 sm:pl-5"
          required
        />
        <Button
          type="submit"
          size="lg"
          disabled={busy || !url.trim() || waitingForCaptcha}
        >
          {busy ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              {copy.submitting}
            </>
          ) : (
            <>
              {copy.submit}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </>
          )}
        </Button>
      </div>

      {error && (
        <p
          id="diagnostico-url-error"
          role="alert"
          className="text-bad mt-3 text-center text-sm"
        >
          {error}
        </p>
      )}

      {turnstileEnabled && !busy && (
        <div className="mx-auto mt-4 max-w-xs">
          <TurnstileField
            onToken={setToken}
            onExpire={() => setToken(null)}
            onError={() => setToken(null)}
          />
        </div>
      )}

      <ul className="text-muted mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs">
        {copy.trust.map((item) => (
          <li key={item} className="flex items-center gap-1.5">
            <Check className="text-good h-3.5 w-3.5" aria-hidden />
            {item}
          </li>
        ))}
      </ul>
    </form>
  );
};
