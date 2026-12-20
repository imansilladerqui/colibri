import type { Metadata } from "next";
import Link from "next/link";
import { DIAGNOSTICO, SITE } from "@/lib/constants";
import { ArrowLeft } from "lucide-react";
import { DiagnosticoApp } from "@/components/diagnostico/diagnostico-app";
import { buildDiagnosticoJsonLd, serializeJsonLd } from "@/lib/seo/json-ld";

export const metadata: Metadata = {
  title: DIAGNOSTICO.meta.title,
  description: DIAGNOSTICO.meta.description,
  alternates: { canonical: "/diagnostico" },
  openGraph: {
    title: DIAGNOSTICO.meta.title,
    description: DIAGNOSTICO.meta.description,
    url: "/diagnostico",
  },
};

// PageSpeed runs take 20–40 s; this also sets the timeout for the page's Server Actions.
export const maxDuration = 60;

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const DiagnosticoPage = async ({ searchParams }: PageProps) => {
  const hero = DIAGNOSTICO.hero;
  const { url } = await searchParams;
  const initialUrl = typeof url === "string" ? url.slice(0, 2048) : "";

  return (
    <section className="diag">
      {/* Same GTM event as the header logo, so GTM needs no change */}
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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(buildDiagnosticoJsonLd()),
        }}
      />
      <DiagnosticoApp
        initialUrl={initialUrl}
        hero={
          <header className="diag-hero">
            <p className="plumas-eyebrow">{hero.eyebrow}</p>
            <h1 className="diag-title">
              {hero.headline} <em>{hero.headlineAccent}</em>
            </h1>
            <p className="diag-lead">{hero.tagline}</p>
          </header>
        }
      />
    </section>
  );
};

export default DiagnosticoPage;
