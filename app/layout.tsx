import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import localFont from "next/font/local";
import "./globals.css";
import { CookieConsent } from "@/components/analytics/cookie-consent";
import { GtmTracker } from "@/components/analytics/gtm-tracker";
import { LenisProvider } from "@/components/providers/lenis-provider";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { SEO, SITE } from "@/lib/constants";
import { buildSiteJsonLd, serializeJsonLd } from "@/lib/seo/json-ld";
import { buildSeasonScript } from "@/lib/seasonal";
import { SeasonClockSync } from "@/components/seasonal/season-clock-sync";

// Self-hosted (Fontsource) so builds never depend on fetching Google Fonts.
const dmSans = localFont({
  variable: "--font-dm-sans",
  src: "../node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
  weight: "100 1000",
  display: "swap",
});

const lora = localFont({
  variable: "--font-lora",
  src: "../node_modules/@fontsource-variable/lora/files/lora-latin-wght-normal.woff2",
  weight: "400 700",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: SEO.home.title,
    template: `%s | ${SITE.name}`,
  },
  description: SEO.home.description,
  alternates: {
    canonical: "/",
    // Plain summary for AI assistants (llmstxt.org).
    types: { "text/markdown": "/llms.txt" },
  },
  authors: [{ name: SITE.name, url: SITE.url }],
  creator: SITE.name,
  publisher: SITE.name,
  category: "technology",
  openGraph: {
    title: SEO.home.title,
    description: SEO.home.description,
    type: "website",
    locale: "es_ES",
    siteName: SITE.name,
    url: SITE.url,
  },
  twitter: {
    card: "summary_large_image",
    title: SEO.home.title,
    description: SEO.home.description,
  },
  robots: { index: true, follow: true },
  icons: {
    icon: [{ url: "/hummingbird.svg", type: "image/svg+xml" }],
    shortcut: "/hummingbird.svg",
  },
};

const seasonScript = buildSeasonScript();

const RootLayout = ({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) => {
  return (
    // suppressHydrationWarning: the season script sets data-season on <html> before hydration.
    <html
      lang="es"
      className={`${dmSans.variable} ${lora.variable}`}
      suppressHydrationWarning
    >
      <head>
        {seasonScript && (
          <script dangerouslySetInnerHTML={{ __html: seasonScript }} />
        )}
      </head>
      <body className="noise-overlay font-sans antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(buildSiteJsonLd()),
          }}
        />
        <GtmTracker />
        <SeasonClockSync />
        <LenisProvider>
          <Header />
          <main>{children}</main>
          <Footer />
        </LenisProvider>
        <CookieConsent />
        <Analytics />
      </body>
    </html>
  );
};

export default RootLayout;
