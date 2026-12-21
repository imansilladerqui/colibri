import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import {
  buildHotelDiagnosticoJsonLd,
  serializeJsonLd,
} from "@/lib/seo/json-ld";
import { DIAGNOSTICO, DIAGNOSTICO_HOTEL as D, SITE } from "@/lib/constants";
import { HotelDiagnosticoApp } from "@/components/hoteles/hotel-diagnostico-app";

// Not linked from the site's nav, but public: in the sitemap and llms.txt.
export const metadata: Metadata = {
  title: D.meta.title,
  description: D.meta.description,
  alternates: { canonical: D.path },
  openGraph: {
    title: D.meta.title,
    description: D.meta.description,
    url: D.path,
  },
};

// PageSpeed runs take 20–40 s; this also sets the timeout for the page's Server Actions.
export const maxDuration = 60;

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const HotelDiagnosticoPage = async ({ searchParams }: PageProps) => {
  const { url } = await searchParams;
  const initialUrl = typeof url === "string" ? url.slice(0, 2048) : "";

  return (
    <section className="diag hotel">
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
          __html: serializeJsonLd(buildHotelDiagnosticoJsonLd()),
        }}
      />
      <HotelDiagnosticoApp
        initialUrl={initialUrl}
        hero={
          <header className="diag-hero">
            <p className="plumas-eyebrow">{D.hero.eyebrow}</p>
            <h1 className="diag-title">
              {D.hero.headline} <em>{D.hero.headlineAccent}</em>
            </h1>
            <p className="diag-lead">{D.hero.tagline}</p>
          </header>
        }
      />
    </section>
  );
};

export default HotelDiagnosticoPage;
