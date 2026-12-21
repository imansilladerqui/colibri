import type { MetadataRoute } from "next";
import {
  CALCULADORA_COMISIONES,
  DIAGNOSTICO_HOTEL,
  SITE,
} from "@/lib/constants";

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
      url: `${baseUrl}${DIAGNOSTICO_HOTEL.path}`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}${CALCULADORA_COMISIONES.path}`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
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
