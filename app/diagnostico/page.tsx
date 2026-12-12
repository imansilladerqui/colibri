import type { Metadata } from "next";
import { DIAGNOSTICO } from "@/lib/constants";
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
    <section className="relative overflow-hidden px-6 pt-32 pb-24 md:pt-40">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(buildDiagnosticoJsonLd()),
        }}
      />
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
        <div className="mesh-blob bg-accent/20 top-10 -left-24 h-80 w-80" />
        <div className="mesh-blob bg-sage/25 top-40 right-0 h-96 w-96" />
      </div>

      <div className="mx-auto mb-12 max-w-3xl text-center">
        <p className="text-eyebrow mb-4">{hero.eyebrow}</p>
        <h1 className="font-display text-foreground text-4xl font-semibold tracking-tight md:text-6xl">
          {hero.headline}{" "}
          <span className="text-headline-highlight">{hero.headlineAccent}</span>
        </h1>
        <p className="text-muted mx-auto mt-6 max-w-2xl text-lg">
          {hero.tagline}
        </p>
      </div>

      <DiagnosticoApp initialUrl={initialUrl} />
    </section>
  );
};

export default DiagnosticoPage;
