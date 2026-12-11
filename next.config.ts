import type { NextConfig } from "next";

/**
 * /diagnostico is served by a separate Next.js app (multi-zone micro-frontend,
 * repo `colibri-diagnostico`, basePath "/diagnostico"). The rewrite is only
 * added when DIAGNOSTICO_URL is set, e.g. https://colibri-diagnostico.vercel.app
 * in production. Locally the diagnostico app runs on :3000, so run this site
 * with `DIAGNOSTICO_URL=http://localhost:3000 pnpm dev --port 3001`.
 */
const diagnosticoUrl = process.env.DIAGNOSTICO_URL?.trim().replace(/\/$/, "");

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  async rewrites() {
    if (!diagnosticoUrl) return [];
    return [
      {
        source: "/diagnostico",
        destination: `${diagnosticoUrl}/diagnostico`,
      },
      {
        source: "/diagnostico/:path+",
        destination: `${diagnosticoUrl}/diagnostico/:path+`,
      },
    ];
  },
};

export default nextConfig;
