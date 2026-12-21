import type { MetadataRoute } from "next";
import {
  CALCULADORA_COMISIONES,
  DIAGNOSTICO_HOTEL,
  SITE,
} from "@/lib/constants";

// No lastModified: a build-time date marks every page as changed on each deploy,
// which teaches crawlers to ignore it. Add real dates per page if they are tracked.
const sitemap = (): MetadataRoute.Sitemap => {
  const baseUrl = SITE.url;

  return [
    { url: baseUrl, changeFrequency: "monthly", priority: 1 },
    {
      url: `${baseUrl}/diagnostico`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}${DIAGNOSTICO_HOTEL.path}`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}${CALCULADORA_COMISIONES.path}`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/cookies`,
      changeFrequency: "yearly",
      priority: 0.2,
    },
  ];
};

export default sitemap;
