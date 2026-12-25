"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { GoogleTagManager } from "@next/third-parties/google";
import { GTM_ID, isGtmEnabled } from "@/lib/analytics/gtm";
import {
  saveConsent,
  subscribeToPreferencesRequest,
  type ConsentChoice,
} from "@/lib/analytics/consent";
import { Button } from "@/components/ui/button";
import { useConsent } from "./use-consent";

export const CookieConsent = () => {
  const consent = useConsent();
  const [reopened, setReopened] = useState(false);

  useEffect(() => subscribeToPreferencesRequest(() => setReopened(true)), []);

  if (!isGtmEnabled()) return null;

  const choose = (choice: ConsentChoice) => {
    const wasGranted = consent === "granted";
    saveConsent(choice);
    setReopened(false);
    // GTM cannot be unloaded: reload so the page runs without it.
    if (wasGranted && choice === "denied") window.location.reload();
  };

  const showBanner = consent === null || reopened;

  return (
    <>
      {consent === "granted" && <GoogleTagManager gtmId={GTM_ID} />}
      {showBanner && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label="Preferencias de cookies"
          className="border-border bg-card/95 fixed right-3 bottom-3 left-3 z-50 rounded-xl border p-3 text-xs shadow-lg backdrop-blur sm:left-auto sm:max-w-xs"
        >
          <p className="text-muted">
            Usamos cookies de analítica para mejorar la web.{" "}
            <Link
              href="/cookies"
              className="text-foreground underline underline-offset-2"
            >
              Más info
            </Link>
          </p>
          <div className="mt-1.5 flex justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 px-3"
              onClick={() => choose("denied")}
            >
              Rechazar
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className="h-8 px-3"
              onClick={() => choose("granted")}
            >
              Aceptar
            </Button>
          </div>
        </section>
      )}
    </>
  );
};
