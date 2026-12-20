import type { MetadataRoute } from "next";
import { SITE } from "@/lib/constants";

const sitemap = (): MetadataRoute.Sitemap => {
  const baseUrl = SITE.url;
  const lastModified = new Date();

  return [
    { url: baseUrl, lastModified, changeFrequency: "monthly", priority: 1 },
    {
      url: `${baseUrl}/diagnostico`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/cookies`,
      lastModified,
      changeFrequency: "yearly",
      priority: 0.2,
    },
  ];
};

export default sitemap;
