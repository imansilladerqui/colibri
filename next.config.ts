import type { NextConfig } from "next";

/** Sent with every page and file. HTTPS (HSTS) is already forced by Vercel. */
const securityHeaders = [
  // Browsers must not guess a file's type from its contents.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Other sites only see our domain, not the full address, when a visitor
  // follows a link.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The site never uses the camera, microphone or location.
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
  // No other site may show ours inside a frame (clickjacking).
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
];

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
};

export default nextConfig;
