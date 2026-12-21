import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DIAGNOSTICO, SITE } from "@/lib/constants";
import { CONSENT_STORAGE_KEY } from "@/lib/analytics/consent";
import { CookiePreferencesButton } from "@/components/analytics/cookie-preferences-button";

export const metadata: Metadata = {
  title: "Política de cookies",
  description: `Qué cookies usa ${SITE.name}, para qué y cómo aceptarlas o rechazarlas.`,
  alternates: { canonical: "/cookies" },
};

const UPDATED = "12 de diciembre de 2026";

const CookiesPage = () => (
  <article className="mx-auto max-w-3xl px-6 pt-8 pb-24">
    <Link
      href="/"
      className="diag-home"
      aria-label={DIAGNOSTICO.homeLink.aria}
      data-gtm-event="logo_click"
      data-gtm-location="header"
      data-gtm-text={SITE.name}
      data-gtm-url="/"
    >
      <ArrowLeft className="diag-home-arrow" aria-hidden />
      {DIAGNOSTICO.homeLink.label}
    </Link>
    <p className="text-eyebrow mb-4">Legal</p>
    <h1 className="font-display text-foreground text-4xl font-semibold tracking-tight md:text-5xl">
      Política de cookies
    </h1>
    <p className="text-muted mt-3 text-sm">Última actualización: {UPDATED}</p>

    <div className="text-muted [&_h2]:font-display [&_h2]:text-foreground [&_strong]:text-foreground mt-10 space-y-8 leading-relaxed [&_h2]:mb-3 [&_h2]:text-2xl [&_h2]:font-semibold">
      <section>
        <h2>Qué son las cookies</h2>
        <p>
          Son pequeños archivos que una web guarda en tu navegador para recordar
          información entre visitas. En {SITE.name} solo usamos las
          imprescindibles para que la web funcione y, si las aceptas, las de
          analítica.
        </p>
      </section>

      <section>
        <h2>Imprescindibles</h2>
        <p>
          No necesitan tu consentimiento porque sin ellas la web no funciona.
        </p>
        <ul className="mt-3 list-disc space-y-2 pl-6">
          <li>
            <strong>Tu elección sobre cookies</strong> (
            <code>{CONSENT_STORAGE_KEY}</code>): se guarda en el almacenamiento
            local de tu navegador para no volver a preguntarte. No caduca hasta
            que borres los datos del navegador.
          </li>
          <li>
            <strong>Cloudflare Turnstile</strong>: en los formularios, comprueba
            que quien los envía es una persona y no un bot. No se usa para
            seguirte ni para publicidad.
          </li>
        </ul>
      </section>

      <section>
        <h2>Analítica (solo si aceptas)</h2>
        <p>
          Usamos <strong>Google Tag Manager</strong> y las herramientas de
          medición de Google que carga, como <strong>Google Analytics</strong>,
          para saber cuántas personas nos visitan, qué secciones leen y si el
          diagnóstico les resulta útil. Las cookies de Google Analytics (
          <code>_ga</code> y <code>_ga_*</code>) duran hasta 2 años.
        </p>
        <p className="mt-3">
          Hasta que no pulses «Aceptar», la web no carga ninguna de estas
          herramientas ni envía datos a Google. Google puede tratar los datos
          fuera del Espacio Económico Europeo, con las garantías del Marco de
          Privacidad de Datos UE-EE. UU.
        </p>
      </section>

      <section>
        <h2>Cómo cambiar tu elección</h2>
        <p>
          Puedes aceptar o rechazar las cookies de analítica en cualquier
          momento:
        </p>
        <div className="mt-4">
          <CookiePreferencesButton />
        </div>
        <p className="mt-4">
          También puedes borrarlas desde la configuración de tu navegador. Si
          las rechazas, la web funciona igual.
        </p>
      </section>

      <section>
        <h2>Contacto</h2>
        <p>
          Si tienes cualquier duda, escríbenos a{" "}
          <a
            href={`mailto:${SITE.email}`}
            className="text-foreground underline underline-offset-2"
          >
            {SITE.email}
          </a>
          .
        </p>
      </section>
    </div>
  </article>
);

export default CookiesPage;
