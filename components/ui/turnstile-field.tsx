"use client";

import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { useEffect, useRef } from "react";

/** If no token arrives in this time, we tell the visitor instead of waiting. */
export const TURNSTILE_GIVE_UP_MS = 15_000;

type TurnstileFieldProps = {
  onToken: (token: string) => void;
  onExpire: () => void;
  onError: () => void;
  /**
   * The check can't finish here: widget error, unsupported browser (some
   * in-app browsers, like Instagram's), timeout, or no token after
   * TURNSTILE_GIVE_UP_MS.
   */
  onUnavailable?: () => void;
};

export const TurnstileField = ({
  onToken,
  onExpire,
  onError,
  onUnavailable,
}: TurnstileFieldProps) => {
  const ref = useRef<TurnstileInstance>(null);
  const solved = useRef(false);
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();

  useEffect(() => {
    if (!siteKey || !onUnavailable) return;
    const id = window.setTimeout(() => {
      if (!solved.current) onUnavailable();
    }, TURNSTILE_GIVE_UP_MS);
    return () => window.clearTimeout(id);
  }, [siteKey, onUnavailable]);

  if (!siteKey) {
    return null;
  }

  return (
    <Turnstile
      ref={ref}
      siteKey={siteKey}
      onSuccess={(token) => {
        solved.current = true;
        onToken(token);
      }}
      onExpire={() => {
        ref.current?.reset();
        onExpire();
      }}
      onError={() => {
        ref.current?.reset();
        onError();
        onUnavailable?.();
      }}
      onUnsupported={() => onUnavailable?.()}
      onTimeout={() => onUnavailable?.()}
      options={{ theme: "light", size: "flexible" }}
    />
  );
};
