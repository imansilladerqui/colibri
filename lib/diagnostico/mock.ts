import "server-only";

import type { PsiResponse } from "@/lib/diagnostico/psi";

/**
 * Local-development stand-in for a PageSpeed Insights response, used only when
 * PSI_MOCK=1 and no PAGESPEED_API_KEY is set. Mimics a typical slow small-business site.
 */
export const mockPsiResponse = (url: string): PsiResponse => {
  const audit = (
    id: string,
    title: string,
    score: number | null,
    extra: Partial<PsiResponse["lighthouseResult"]["audits"][string]> = {},
  ) => ({ id, title, score, scoreDisplayMode: "metricSavings", ...extra });

  const binary = (id: string, title: string, score: 0 | 1) => ({
    id,
    title,
    score,
    scoreDisplayMode: "binary",
  });

  const audits = {
    "largest-contentful-paint": audit(
      "largest-contentful-paint",
      "Largest Contentful Paint",
      0.21,
      { displayValue: "5,8 s", scoreDisplayMode: "numeric" },
    ),
    "first-contentful-paint": audit(
      "first-contentful-paint",
      "First Contentful Paint",
      0.48,
      { displayValue: "2,9 s", scoreDisplayMode: "numeric" },
    ),
    "total-blocking-time": audit(
      "total-blocking-time",
      "Total Blocking Time",
      0.31,
      { displayValue: "780 ms", scoreDisplayMode: "numeric" },
    ),
    "cumulative-layout-shift": audit(
      "cumulative-layout-shift",
      "Cumulative Layout Shift",
      0.62,
      { displayValue: "0,18", scoreDisplayMode: "numeric" },
    ),
    "speed-index": audit("speed-index", "Speed Index", 0.4, {
      displayValue: "5,1 s",
      scoreDisplayMode: "numeric",
    }),
    "image-delivery-insight": audit(
      "image-delivery-insight",
      "Mejora la entrega de imágenes",
      0,
      {
        displayValue: "Ahorro estimado de 1.840 KiB",
        metricSavings: { LCP: 1650 },
      },
    ),
    "render-blocking-insight": audit(
      "render-blocking-insight",
      "Solicitudes que bloquean el renderizado",
      0,
      {
        displayValue: "Ahorro estimado de 1.120 ms",
        metricSavings: { FCP: 1120, LCP: 1120 },
      },
    ),
    "third-parties-insight": audit("third-parties-insight", "Terceros", 0.5, {
      metricSavings: { TBT: 420 },
    }),
    "unused-javascript": audit(
      "unused-javascript",
      "Reduce el JavaScript que no se usa",
      0.3,
      {
        displayValue: "Ahorro estimado de 412 KiB",
        details: { type: "opportunity", overallSavingsMs: 900 },
      },
    ),
    "lcp-discovery-insight": audit(
      "lcp-discovery-insight",
      "Descubrimiento de la solicitud de LCP",
      0,
      { metricSavings: { LCP: 600 } },
    ),
    "cls-culprits-insight": audit(
      "cls-culprits-insight",
      "Causas de los cambios de diseño",
      0,
      { metricSavings: { CLS: 0.18 } },
    ),
    "font-display-insight": audit(
      "font-display-insight",
      "Visualización de fuentes",
      0.5,
      { displayValue: "Ahorro estimado de 80 ms", metricSavings: { FCP: 80 } },
    ),
    "cache-insight": audit(
      "cache-insight",
      "Usa tiempos de vida de caché eficientes",
      0.5,
      {
        displayValue: "Ahorro estimado de 640 KiB",
        metricSavings: { LCP: 150 },
      },
    ),
    "color-contrast": binary(
      "color-contrast",
      "Los colores de fondo y de primer plano no tienen una relación de contraste adecuada",
      0,
    ),
    "image-alt": binary(
      "image-alt",
      "Los elementos de imagen no tienen atributos [alt]",
      0,
    ),
    "button-name": binary(
      "button-name",
      "Los botones no tienen nombres accesibles",
      0,
    ),
    label: binary(
      "label",
      "Los elementos de formulario no tienen etiquetas asociadas",
      0,
    ),
    "html-has-lang": binary(
      "html-has-lang",
      "El elemento <html> tiene un atributo [lang]",
      1,
    ),
    "target-size": binary(
      "target-size",
      "Las áreas táctiles no tienen un tamaño o espaciado suficiente",
      0,
    ),
    "meta-description": binary(
      "meta-description",
      "El documento no tiene una metadescripción",
      0,
    ),
    "document-title": binary(
      "document-title",
      "El documento tiene un elemento <title>",
      1,
    ),
    "link-text": binary(
      "link-text",
      "Los enlaces no tienen texto descriptivo",
      0,
    ),
  } as PsiResponse["lighthouseResult"]["audits"];

  return {
    loadingExperience: {
      origin_fallback: true,
      metrics: {
        LARGEST_CONTENTFUL_PAINT_MS: { percentile: 3900, category: "AVERAGE" },
        INTERACTION_TO_NEXT_PAINT: { percentile: 540, category: "SLOW" },
        CUMULATIVE_LAYOUT_SHIFT_SCORE: { percentile: 14, category: "AVERAGE" },
      },
    },
    lighthouseResult: {
      finalDisplayedUrl: url,
      categories: {
        performance: {
          score: 0.38,
          auditRefs: [
            { id: "largest-contentful-paint", weight: 25, group: "metrics" },
            { id: "total-blocking-time", weight: 30, group: "metrics" },
            ...[
              "image-delivery-insight",
              "render-blocking-insight",
              "third-parties-insight",
              "unused-javascript",
              "lcp-discovery-insight",
              "cls-culprits-insight",
              "font-display-insight",
              "cache-insight",
            ].map((id) => ({ id, weight: 0, group: "insights" })),
          ],
        },
        accessibility: {
          score: 0.74,
          auditRefs: [
            { id: "color-contrast", weight: 7 },
            { id: "image-alt", weight: 10 },
            { id: "button-name", weight: 10 },
            { id: "label", weight: 7 },
            { id: "html-has-lang", weight: 7 },
            { id: "target-size", weight: 7 },
          ],
        },
        seo: {
          score: 0.83,
          auditRefs: [
            { id: "meta-description", weight: 1 },
            { id: "document-title", weight: 1 },
            { id: "link-text", weight: 1 },
            { id: "image-alt", weight: 1 },
          ],
        },
        "best-practices": { score: 0.78, auditRefs: [] },
      },
      audits,
    },
  };
};
