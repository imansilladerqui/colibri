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
          aria-labelledby="cookie-consent-title"
          className="border-border bg-card fixed inset-x-4 bottom-4 z-50 mx-auto max-w-2xl rounded-2xl border p-5 shadow-xl md:p-6"
        >
          <h2
            id="cookie-consent-title"
            className="font-display text-foreground text-lg font-semibold"
          >
            ¿Nos dejas medir las visitas?
          </h2>
          <p className="text-muted mt-2 text-sm">
            Usamos cookies de analítica de Google para saber qué partes de la
            web se usan y mejorarla. Solo se activan si aceptas, y puedes
            cambiar de opinión cuando quieras. Más información en la{" "}
            <Link
              href="/cookies"
              className="text-foreground underline underline-offset-2"
            >
              política de cookies
            </Link>
            .
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => choose("denied")}>
              Rechazar
            </Button>
            <Button variant="secondary" onClick={() => choose("granted")}>
              Aceptar
            </Button>
          </div>
        </section>
      )}
    </>
  );
};
