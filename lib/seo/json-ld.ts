import {
  CALCULADORA_COMISIONES,
  CONTACTO,
  DIAGNOSTICO,
  DIAGNOSTICO_HOTEL,
  ESTUDIO,
  HERO,
  PROYECTOS,
  SEO,
  SERVICIOS,
  SITE,
} from "@/lib/constants";

const ORG_ID = `${SITE.url}/#organization`;
const WEBSITE_ID = `${SITE.url}/#website`;
const HOME_ID = `${SITE.url}/#webpage`;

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
      description: `${ESTUDIO.summary} ${HERO.tagline}`,
      slogan: `${HERO.headline} ${HERO.headlineAccent}`,
      email: SITE.email,
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "sales",
        email: SITE.email,
        url: `${SITE.url}/#contacto`,
        availableLanguage: ["es"],
      },
      address: {
        "@type": "PostalAddress",
        addressLocality: "Barcelona",
        addressCountry: "ES",
      },
      areaServed: { "@type": "Country", name: "España" },
      knowsAbout: [
        ...SERVICIOS.items.map((item) => item.title),
        ...PROYECTOS.items.map((item) => item.title),
      ],
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: SERVICIOS.heading,
        itemListElement: SERVICIOS.items.map((item) => ({
          "@type": "Offer",
          itemOffered: {
            "@type": "Service",
            name: item.title,
            description: item.description,
            provider: { "@id": ORG_ID },
            areaServed: { "@type": "Country", name: "España" },
          },
        })),
      },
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
    {
      "@type": "WebPage",
      "@id": HOME_ID,
      url: SITE.url,
      name: SEO.home.title,
      description: SEO.home.description,
      inLanguage: "es-ES",
      isPartOf: { "@id": WEBSITE_ID },
      about: { "@id": ORG_ID },
      primaryImageOfPage: `${SITE.url}/opengraph-image`,
      potentialAction: {
        "@type": "CommunicateAction",
        name: CONTACTO.heading,
        target: `${SITE.url}/#contacto`,
      },
    },
  ] as const,
});

type FreeTool = { title: string; description: string; path: string };

/** A free tool on the site as a web app, offered by the studio. */
const buildFreeToolJsonLd = ({ title, description, path }: FreeTool) => ({
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: title,
  url: `${SITE.url}${path}`,
  description,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  inLanguage: "es-ES",
  isAccessibleForFree: true,
  offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
  provider: { "@id": ORG_ID },
});

/** The free website check. */
export const buildDiagnosticoJsonLd = () =>
  buildFreeToolJsonLd({ ...DIAGNOSTICO.meta, path: "/diagnostico" });

/** The direct-booking diagnosis for hotels. */
export const buildHotelDiagnosticoJsonLd = () =>
  buildFreeToolJsonLd({
    ...DIAGNOSTICO_HOTEL.meta,
    path: DIAGNOSTICO_HOTEL.path,
  });

/** The OTA commission calculator for hotels. */
export const buildCalculadoraJsonLd = () =>
  buildFreeToolJsonLd({
    ...CALCULADORA_COMISIONES.meta,
    path: CALCULADORA_COMISIONES.path,
  });

/** JSON for a <script type="application/ld+json">, with "<" escaped so it cannot close the tag. */
export const serializeJsonLd = (data: unknown) =>
  JSON.stringify(data).replace(/</g, "\\u003c");
