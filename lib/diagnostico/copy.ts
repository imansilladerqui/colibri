import type { AreaId } from "@/lib/diagnostico/types";

/**
 * Plain-language explanations for the Lighthouse audits that matter most to an
 * small business website. Several audits were renamed to "*-insight" in Lighthouse 12/13,
 * so both ids are listed. Anything not listed falls back to AREA_FALLBACK.
 */
export const AUDIT_COPY: Record<string, string> = {
  // --- Velocidad ---
  "render-blocking-resources":
    "Hay archivos que bloquean la carga: el cliente ve una pantalla en blanco más tiempo del necesario.",
  "render-blocking-insight":
    "Hay archivos que bloquean la carga: el cliente ve una pantalla en blanco más tiempo del necesario.",
  "unused-javascript":
    "Se descarga código que la página no usa. En móvil con mala cobertura, cada kilobyte hace esperar a quien quiere reservar, llamar o comprar.",
  "unused-css-rules":
    "Se descargan estilos que no se usan, lo que retrasa que la página aparezca.",
  "uses-optimized-images":
    "Las imágenes pesan más de lo necesario. Tus fotos (platos, local, trabajos, productos) son lo primero que debe cargar rápido.",
  "modern-image-formats":
    "Las imágenes no usan formatos modernos (WebP/AVIF), que pesan bastante menos con la misma calidad.",
  "uses-responsive-images":
    "Se envían imágenes enormes a pantallas de móvil pequeñas: se gastan datos y tiempo del cliente.",
  "image-delivery-insight":
    "Las imágenes pesan más de lo necesario. Tus fotos (platos, local, trabajos, productos) son lo primero que debe cargar rápido.",
  "offscreen-images":
    "Se cargan imágenes que el cliente aún no ve, compitiendo con lo importante.",
  "server-response-time":
    "El servidor tarda en responder. Antes de que se vea nada, el cliente ya está esperando.",
  "document-latency-insight":
    "El servidor tarda en responder. Antes de que se vea nada, el cliente ya está esperando.",
  "total-byte-weight":
    "La página pesa demasiado. En móvil eso se traduce en esperas y en abandono.",
  "mainthread-work-breakdown":
    "El navegador está tan ocupado que la página tarda en responder a los toques del cliente.",
  "bootup-time":
    "Hay demasiado JavaScript que ejecutar: botones como «Reservar» o «Contactar» tardan en reaccionar.",
  "third-party-summary":
    "Scripts de terceros (chats, píxeles, widgets) frenan la página. Conviene revisar cuáles aportan de verdad.",
  "third-parties-insight":
    "Scripts de terceros (chats, píxeles, widgets) frenan la página. Conviene revisar cuáles aportan de verdad.",
  "lcp-lazy-loaded":
    "La imagen principal se carga tarde por error de configuración: es lo primero que el cliente debería ver.",
  "lcp-discovery-insight":
    "La imagen principal se descubre tarde: es lo primero que el cliente debería ver.",
  "largest-contentful-paint-element":
    "El elemento principal de la página tarda en mostrarse.",
  "lcp-breakdown-insight":
    "El elemento principal de la página tarda en mostrarse.",
  "font-display": "El texto queda invisible mientras cargan las fuentes.",
  "font-display-insight":
    "El texto queda invisible mientras cargan las fuentes.",
  "unsized-images":
    "Imágenes sin tamaño reservado hacen que la página «salte» mientras carga y el cliente pulse donde no quería.",
  "layout-shifts":
    "La página «salta» mientras carga: el cliente pierde el sitio o pulsa donde no quería.",
  "cls-culprits-insight":
    "La página «salta» mientras carga: el cliente pierde el sitio o pulsa donde no quería.",
  "legacy-javascript":
    "Se envía código antiguo innecesario a navegadores modernos.",
  "legacy-javascript-insight":
    "Se envía código antiguo innecesario a navegadores modernos.",
  "uses-long-cache-ttl":
    "Los clientes que vuelven descargan todo otra vez en lugar de aprovechar lo que ya tienen.",
  "cache-insight":
    "Los clientes que vuelven descargan todo otra vez en lugar de aprovechar lo que ya tienen.",
  "dom-size":
    "La página tiene una estructura demasiado grande, lo que la hace lenta de pintar y de usar.",
  "dom-size-insight":
    "La página tiene una estructura demasiado grande, lo que la hace lenta de pintar y de usar.",
  redirects:
    "Hay redirecciones encadenadas antes de llegar a la página: tiempo perdido en cada visita.",
  "redirects-insight":
    "Hay redirecciones encadenadas antes de llegar a la página: tiempo perdido en cada visita.",

  // --- Accesibilidad ---
  "color-contrast":
    "Hay textos con poco contraste: difíciles de leer para muchas personas, y también al sol con el móvil.",
  "image-alt":
    "Hay imágenes sin texto alternativo: un lector de pantalla no puede describir lo que muestras.",
  label:
    "Hay campos de formulario sin etiqueta: las reservas, pedidos o el contacto pueden ser imposibles para algunas personas.",
  "button-name":
    "Hay botones sin nombre accesible: un lector de pantalla los anuncia como «botón» sin más.",
  "link-name": "Hay enlaces sin texto descriptivo: no se sabe adónde llevan.",
  "html-has-lang":
    "La página no declara su idioma, lo que confunde a lectores de pantalla y traductores.",
  "heading-order":
    "Los títulos no siguen un orden lógico, lo que dificulta navegar la página.",
  "meta-viewport": "La página impide hacer zoom en el móvil.",
  "target-size":
    "Hay botones o enlaces demasiado pequeños o juntos para pulsarlos con el dedo.",
  "aria-required-attr":
    "Hay componentes interactivos mal descritos para tecnologías de apoyo.",
  "aria-valid-attr-value":
    "Hay componentes interactivos mal descritos para tecnologías de apoyo.",
  "select-name":
    "Hay desplegables sin etiqueta (fechas, número de personas, servicios…) que algunas personas no pueden usar.",
  "frame-title": "Hay contenidos incrustados sin título descriptivo.",
  list: "Hay listas mal estructuradas que confunden a los lectores de pantalla.",

  // --- SEO ---
  "meta-description":
    "Falta la descripción que Google muestra en los resultados: pierdes la ocasión de convencer antes del clic.",
  "document-title":
    "La página no tiene título: es lo primero que se ve en Google y en la pestaña del navegador.",
  "link-text":
    "Hay enlaces con textos genéricos («clic aquí») que no ayudan a Google a entender tu web.",
  "crawlable-anchors": "Google no puede seguir algunos enlaces de tu web.",
  "is-crawlable":
    "La página está bloqueada para Google: no aparecerá en los resultados.",
  "robots-txt":
    "El archivo robots.txt tiene errores que pueden afectar a cómo te indexa Google.",
  hreflang: "Las versiones de idioma están mal declaradas.",
  canonical:
    "La URL canónica está mal configurada: puede generar contenido duplicado.",
  "http-status-code": "La página devuelve un código de error a Google.",
};

export const AREA_FALLBACK: Record<AreaId, string> = {
  velocidad: "Este punto hace que tu web tarde más en cargar en móvil.",
  experiencia: "Afecta a cómo perciben la web tus clientes reales.",
  accesibilidad:
    "Este punto impide o dificulta el uso de tu web a personas con discapacidad.",
  seo: "Este punto dificulta que Google entienda y muestre bien tu web.",
};

export const AREA_LABELS: Record<AreaId, string> = {
  velocidad: "Velocidad",
  experiencia: "Experiencia real",
  accesibilidad: "Accesibilidad",
  seo: "SEO técnico",
};

export const AREA_SUMMARY: Record<
  AreaId,
  Record<"good" | "mid" | "bad" | "none", string>
> = {
  velocidad: {
    good: "Tu web carga rápido en móvil. Buen trabajo.",
    mid: "Tu web carga, pero más lento de lo que espera un cliente en móvil.",
    bad: "Tu web es lenta en móvil. Muchos visitantes se irán antes de ver lo que ofreces.",
    none: "No hemos podido medir la velocidad.",
  },
  experiencia: {
    good: "Tus clientes reales tienen una experiencia rápida y estable.",
    mid: "Parte de tus clientes reales nota lentitud o saltos en la página.",
    bad: "Tus clientes reales sufren una web lenta o que no responde bien.",
    none: "Google no tiene datos de usuarios reales de tu web: no sabes qué viven tus clientes.",
  },
  accesibilidad: {
    good: "No detectamos problemas automáticos importantes. Una revisión manual completa la evaluación.",
    mid: "Hay barreras que dificultan el uso a personas con discapacidad.",
    bad: "Hay barreras graves que impiden a algunas personas usar tu web.",
    none: "No hemos podido evaluar la accesibilidad.",
  },
  seo: {
    good: "Lo básico del SEO técnico está bien resuelto.",
    mid: "Hay detalles técnicos que restan visibilidad en Google.",
    bad: "Hay problemas técnicos que dificultan aparecer en Google.",
    none: "No hemos podido evaluar el SEO técnico.",
  },
};
