import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { GoogleTagManagerRoot } from "@/components/analytics/google-tag-manager-root";
import { GtmTracker } from "@/components/analytics/gtm-tracker";
import { LenisProvider } from "@/components/providers/lenis-provider";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { HERO, SITE } from "@/lib/constants";
import { buildSiteJsonLd, serializeJsonLd } from "@/lib/seo/json-ld";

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
    default: `${SITE.name} — Estudio de productos digitales`,
    template: `%s | ${SITE.name}`,
  },
  description: HERO.tagline,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: SITE.name,
    description: HERO.tagline,
    type: "website",
    locale: "es_ES",
    siteName: SITE.name,
    url: SITE.url,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE.name,
    description: HERO.tagline,
  },
  robots: { index: true, follow: true },
  icons: {
    icon: [{ url: "/hummingbird.svg", type: "image/svg+xml" }],
    shortcut: "/hummingbird.svg",
  },
};

const RootLayout = ({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) => {
  return (
    <html lang="es" className={`${dmSans.variable} ${lora.variable}`}>
      <body className="noise-overlay font-sans antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(buildSiteJsonLd()),
          }}
        />
        <GoogleTagManagerRoot />
        <GtmTracker />
        <LenisProvider>
          <Header />
          <main>{children}</main>
          <Footer />
        </LenisProvider>
      </body>
    </html>
  );
};

export default RootLayout;
