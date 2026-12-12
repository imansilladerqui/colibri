import { DIAGNOSTICO, HERO, SERVICIOS, SITE } from "@/lib/constants";

const ORG_ID = `${SITE.url}/#organization`;
const WEBSITE_ID = `${SITE.url}/#website`;

/** Structured data for the studio: who it is, where, what it does and its profiles. */
export const buildSiteJsonLd = () => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ProfessionalService",
      "@id": ORG_ID,
      name: SITE.name,
      alternateName: SITE.shortName,
      url: SITE.url,
      logo: `${SITE.url}/hummingbird.png`,
      image: `${SITE.url}/opengraph-image`,
      description: `${SITE.name} es un estudio de productos digitales en Barcelona. ${HERO.tagline}`,
      email: SITE.email,
      address: {
        "@type": "PostalAddress",
        addressLocality: "Barcelona",
        addressCountry: "ES",
      },
      areaServed: { "@type": "Country", name: "España" },
      knowsAbout: SERVICIOS.items.map((item) => item.title),
      ...(SITE.sameAs.length > 0 && { sameAs: SITE.sameAs }),
    },
    {
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      url: SITE.url,
      name: SITE.name,
      inLanguage: "es-ES",
      publisher: { "@id": ORG_ID },
    },
  ] as const,
});

/** The free website check as a web app, offered by the studio. */
export const buildDiagnosticoJsonLd = () => ({
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: DIAGNOSTICO.meta.title,
  url: `${SITE.url}/diagnostico`,
  description: DIAGNOSTICO.meta.description,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  inLanguage: "es-ES",
  isAccessibleForFree: true,
  offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
  provider: { "@id": ORG_ID },
});

/** JSON for a <script type="application/ld+json">, with "<" escaped so it cannot close the tag. */
export const serializeJsonLd = (data: unknown) =>
  JSON.stringify(data).replace(/</g, "\\u003c");
