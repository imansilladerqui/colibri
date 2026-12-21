import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buildCalculadoraJsonLd, serializeJsonLd } from "@/lib/seo/json-ld";
import {
  CALCULADORA_COMISIONES as C,
  DIAGNOSTICO,
  SITE,
} from "@/lib/constants";
import { CalculadoraComisiones } from "@/components/calculadora/calculadora-comisiones";

// Not linked from the site's nav, but public: in the sitemap and llms.txt,
// and indexed by search engines (inherits the root layout's robots).
export const metadata: Metadata = {
  title: C.meta.title,
  description: C.meta.description,
  alternates: { canonical: C.path },
  openGraph: {
    title: C.meta.title,
    description: C.meta.description,
    url: C.path,
  },
};

const CalculadoraComisionesPage = () => (
  <section className="diag">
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
        __html: serializeJsonLd(buildCalculadoraJsonLd()),
      }}
    />
    <header className="diag-hero">
      <p className="plumas-eyebrow">{C.hero.eyebrow}</p>
      <h1 className="diag-title">
        {C.hero.headline} <em>{C.hero.headlineAccent}</em>
      </h1>
      <p className="diag-lead">{C.hero.tagline}</p>
    </header>
    <CalculadoraComisiones />
  </section>
);

export default CalculadoraComisionesPage;
