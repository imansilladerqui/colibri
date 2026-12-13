import type { LucideIcon } from "lucide-react";
import {
  Building2,
  Car,
  Compass,
  Layers,
  LayoutDashboard,
  LineChart,
  Palette,
  Hotel,
  Rocket,
  Ship,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Wallet,
} from "lucide-react";

const INSTAGRAM = {
  handle: "@estudio.colibri",
  url: "https://www.instagram.com/estudio.colibri/",
} as const;

export const SITE = {
  name: "Estudio Colibrí",
  shortName: "Colibrí",
  /** Canonical URL: metadata, sitemap, robots and absolute links in emails. */
  url: "https://www.estudiocolibri.es",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "hola@estudiocolibri.es",
  location: "Barcelona, España",
  /** Public profiles (LinkedIn, GitHub, Instagram…): tell Google which "Colibrí" this is. */
  instagram: INSTAGRAM,
  sameAs: [INSTAGRAM.url] as readonly string[],
} as const;

/** Search snippets: what Google shows. Keep titles ≤ 60 characters and descriptions ≤ 155. */
export const SEO = {
  home: {
    title: `${SITE.name} — Desarrollo web y apps en Barcelona`,
    description:
      "Estudio de productos digitales en Barcelona: diseño UX, desarrollo web, apps iOS y Android y plataformas a medida, de la idea al lanzamiento.",
  },
} as const;

export const NAV: readonly { id: string; label: string; href?: string }[] = [
  { id: "estudio", label: "Estudio" },
  { id: "proyectos", label: "Proyectos" },
  { id: "servicios", label: "Servicios" },
  { id: "contacto", label: "Contacto" },
  { id: "diagnostico", label: "Diagnóstico", href: "/diagnostico" },
] as const;

export const HERO = {
  eyebrow: "Estudio de productos digitales · Barcelona",
  headline: "Creamos productos",
  headlineAccent: "que escalan.",
  tagline: "Diseño y desarrollo para web, móvil y plataformas.",
  ctaWork: "Ver proyectos",
  ctaContact: "Iniciar proyecto",
} as const;

/**
 * Hero greetings of each season, not tied to a day: every visit or reload shows
 * another one at random.
 */
export const FESTIVO = {
  navidad: [
    { badge: "Feliz Nochebuena", text: "Que esta noche sea para los tuyos" },
    { badge: "Nochebuena", text: "Cierra el portátil: hoy toca cenar" },
    { badge: "Noche de paz", text: "Un abrazo de todo el estudio" },
  ],
  "ano-nuevo": [
    { badge: "Nochevieja", text: "Que el año acabe por todo lo alto" },
    { badge: "Ten las uvas a mano", text: "Doce campanadas, doce deseos" },
    { badge: "Última noche del año", text: "Brindamos por lo que viene" },
  ],
  reyes: [
    { badge: "Noche de Reyes", text: "Deja los zapatos preparados" },
    { badge: "Esta noche vienen", text: "Agua para los camellos" },
    { badge: "Noche mágica", text: "A dormir pronto, que llegan los Reyes" },
  ],
} as const;

/** Live countdown on 31 Dec and the 12 campanadas at midnight. */
export const NOCHEVIEJA = {
  countdown: "Faltan",
  countdownSuffix: "para las campanadas",
  bells: "Las campanadas",
  /** One grape per bell. */
  grape: (n: number) => `Uva ${n} de 12`,
} as const;

/** Toggle that stops the holiday animations. */
export const DECORACION = {
  pause: "Pausar animaciones",
  play: "Reanudar animaciones",
} as const;

export const ESTUDIO = {
  label: "01 — Estudio",
  heading: "Productos, no solo interfaces",
  summary:
    "Estudio Colibrí es un estudio de productos digitales en Barcelona. Te acompañamos desde la idea hasta el lanzamiento para crear un producto digital que impulse tu negocio.",
  stats: [
    {
      id: "experience",
      value: "10 años",
      label: "Construyendo productos web y móviles",
    },
    { id: "location", value: "Barcelona", label: "Ubicación" },
    { id: "delivery", value: "End-to-end", label: "De la idea al lanzamiento" },
  ],
} as const;

export type WorkAccent = "coral" | "sage" | "mustard";

export const PROYECTOS = {
  label: "02 — Proyectos",
  heading: "Donde generamos impacto",
  intro:
    "En sectores muy distintos acompañamos a negocios con productos digitales con impacto real.",
  items: [
    {
      id: "hospitality",
      accent: "coral" as WorkAccent,
      icon: Hotel,
      title: "Turismo y hostelería",
      tagline:
        "Reservas, gestión y experiencias digitales para hoteles, restaurantes y negocios de hostelería.",
    },
    {
      id: "automotive",
      accent: "sage" as WorkAccent,
      icon: Car,
      title: "Movilidad",
      tagline:
        "Productos digitales para el tracking y la movilidad de productos en tu operación.",
    },
    {
      id: "logistics",
      accent: "coral" as WorkAccent,
      icon: Ship,
      title: "Logística",
      tagline: "Plataformas para operaciones, envíos y relación con clientes.",
    },
    {
      id: "retail",
      accent: "sage" as WorkAccent,
      icon: ShoppingBag,
      title: "Ecommerce",
      tagline:
        "Catálogos y experiencias de compra para marcas que venden online y offline.",
    },
    {
      id: "entertainment",
      accent: "coral" as WorkAccent,
      icon: Sparkles,
      title: "Entretenimiento",
      tagline:
        "Contenido, comunidades y experiencias para audiencias conectadas.",
    },
    {
      id: "construction",
      accent: "sage" as WorkAccent,
      icon: Building2,
      title: "Construcción",
      tagline: "Procesos y herramientas digitales para empresas del sector.",
    },
    {
      id: "fintech",
      accent: "mustard" as WorkAccent,
      icon: Wallet,
      title: "Fintech",
      tagline:
        "Productos financieros digitales claros para usuarios y tu negocio.",
    },
    {
      id: "saas",
      accent: "coral" as WorkAccent,
      icon: LayoutDashboard,
      title: "SaaS y plataformas",
      tagline:
        "Herramientas y plataformas B2B pensadas para crecer con el negocio.",
    },
  ],
} as const;

export const SERVICIOS = {
  label: "03 — Servicios",
  heading: "Qué hacemos",
  intro:
    "Acompañamiento de punta a punta, desde la primera conversación hasta el lanzamiento — y más allá.",
  items: [
    {
      id: "strategy",
      icon: Compass,
      title: "Estrategia y discovery",
      description:
        "Alineamos visión, usuarios y roadmap antes de diseñar una sola pantalla.",
    },
    {
      id: "design",
      icon: Palette,
      title: "UX y diseño visual",
      description:
        "Interfaces que se entienden al instante — pulidas, coherentes con tu marca y listas para lanzar.",
    },
    {
      id: "product",
      icon: Layers,
      title: "Desarrollo de producto",
      description:
        "Construimos el producto completo: apps web, plataformas y los sistemas que las sostienen.",
    },
    {
      id: "mobile",
      icon: Smartphone,
      title: "Experiencias móviles",
      description:
        "Apps con sensación nativa para iOS y Android, con el mismo cuidado que en web.",
    },
    {
      id: "launch",
      icon: Rocket,
      title: "Lanzamiento y entrega",
      description:
        "Soporte en el go-live, control de calidad y una entrega clara para tu negocio.",
    },
    {
      id: "growth",
      icon: LineChart,
      title: "Escala y partnership",
      description:
        "Colaboración a largo plazo mientras tu producto evoluciona — nuevas features, nuevos mercados.",
    },
  ] as const satisfies ReadonlyArray<{
    id: string;
    icon: LucideIcon;
    title: string;
    description: string;
  }>,
} as const;

export const CONTACTO = {
  label: "04 — Contacto",
  heading: "Construyamos algo",
  intro:
    "Cuéntanos tu producto. Trabajamos con startups y negocios consolidados en proyectos nuevos y de escalado.",
  form: {
    name: "Nombre",
    email: "Email",
    message: "Mensaje",
    send: "Enviar mensaje",
    sending: "Enviando…",
    success: "Mensaje enviado. Te responderemos pronto.",
    nameRequired: "Introduce tu nombre",
    emailRequired: "Introduce tu email",
    emailInvalid: "Introduce un email válido",
    messageRequired: "Cuéntanos sobre tu proyecto",
    errorNotConfigured:
      "El email aún no está configurado. Prueba el enlace de correo.",
    errorInvalid: "Revisa el formulario e inténtalo de nuevo.",
    errorCaptcha: "Completa la verificación de seguridad e inténtalo de nuevo.",
    errorTestingSender:
      "El remitente de prueba solo entrega al email de tu cuenta Resend. Usa un dominio verificado en Resend y CONTACT_FROM_EMAIL de producción.",
    errorSend: "No se pudo enviar el mensaje. Inténtalo de nuevo.",
  },
} as const;

export const DIAGNOSTICO = {
  meta: {
    title: "Análisis web gratis: velocidad y SEO",
    description:
      "Descubre en 30 segundos si la web de tu negocio está perdiendo clientes por velocidad, accesibilidad o SEO técnico. Gratis y sin registro.",
  },
  hero: {
    eyebrow: "Diagnóstico web gratuito · Para cualquier negocio",
    headline: "¿Tu web está",
    headlineAccent: "perdiendo clientes?",
    tagline: "Analizamos tu web y te decimos qué mejorar.",
    inputLabel: "Dirección de tu web",
    inputPlaceholder: "tunegocio.es",
    submit: "Analizar mi web",
    submitting: "Analizando…",
    trust: [
      "Datos de Google PageSpeed y Chrome",
      "Medido en móvil",
      "Sin registro",
    ],
  },
  progress: [
    "Abriendo tu web en un móvil de gama media…",
    "Midiendo cuánto tarda en verse lo importante…",
    "Comprobando cómo responde al tocar…",
    "Revisando la accesibilidad (Ley Europea de Accesibilidad)…",
    "Analizando el SEO técnico…",
    "Consultando datos de clientes reales en Chrome…",
    "Preparando tu informe…",
  ],
  progressNote: "Suele tardar entre 20 y 40 segundos.",
  errors: {
    invalid_url:
      "Esa dirección no parece válida. Prueba con algo como tunegocio.es",
    captcha_failed:
      "No hemos podido verificar que no eres un robot. Inténtalo de nuevo.",
    unreachable:
      "No hemos podido abrir esa web. Comprueba la dirección o que la web esté publicada.",
    quota:
      "Ahora mismo hay muchos análisis en curso. Inténtalo de nuevo en unos minutos.",
    not_configured:
      "El diagnóstico no está disponible ahora mismo. Escríbenos y lo hacemos por ti.",
    failed: "Algo ha fallado durante el análisis. Inténtalo de nuevo.",
  },
  results: {
    eyebrow: "Tu diagnóstico",
    overallLabel: "Nota global",
    measuredOn: "Medido en móvil",
    again: "Analizar otra web",
    ratings: {
      good: "Bien",
      "needs-improvement": "Mejorable",
      poor: "Necesita atención",
    },
    verdict: {
      good: "Tu web está en buena forma. Hay margen para afinar, pero la base es sólida.",
      "needs-improvement":
        "Tu web funciona, pero está dejando escapar clientes. Hay mejoras claras con impacto directo.",
      poor: "Tu web está perdiendo clientes. Los problemas que vemos afectan a ventas y visibilidad.",
    },
    fieldTitle: "Lo que viven tus clientes reales",
    fieldSourceUrl:
      "Datos de usuarios reales de Chrome para esta página (últimos 28 días).",
    fieldSourceOrigin:
      "Datos de usuarios reales de Chrome para todo tu dominio (últimos 28 días).",
    fieldEmptyTitle: "Google no tiene datos de tus clientes reales",
    fieldEmpty:
      "Tu web no tiene suficiente tráfico en Chrome para que Google publique datos reales. Eso significa que ahora mismo no sabes qué experiencia tienen tus clientes. Se puede medir instalando monitorización propia.",
    eaaTitle: "Accesibilidad",
    eaa: (count: number) =>
      count === 0
        ? "No hemos detectado problemas automáticos de accesibilidad. Aun así, las pruebas automáticas cubren solo una parte: una revisión manual completa la evaluación."
        : `Hemos detectado ${count} ${count === 1 ? "tipo de problema" : "tipos de problemas"} de accesibilidad: barreras que impiden a algunas personas usar tu web. Si vendes, cobras o aceptas reservas online, la Ley Europea de Accesibilidad (en vigor desde junio de 2025) puede obligarte a corregirlas.`,
    eaaNote:
      "Las microempresas de servicios (menos de 10 empleados y menos de 2 M€ de facturación) están exentas.",
    issuesTitle: "Lo que más está frenando tu web",
    issuesSubtitle: "Ordenado por impacto. Explicado sin tecnicismos.",
    severity: {
      alta: "Impacto alto",
      media: "Impacto medio",
      baja: "Impacto bajo",
    },
    lockedTitle: (n: number) =>
      `${n} ${n === 1 ? "problema más" : "problemas más"} en tu informe completo`,
  },
  gate: {
    title: "Recibe el informe completo",
    subtitle:
      "Todos los problemas ordenados por prioridad, explicados en lenguaje de negocio, en pantalla y en tu email.",
    emailLabel: "Tu email",
    emailPlaceholder: "tu@negocio.es",
    nameLabel: "Tu nombre (opcional)",
    namePlaceholder: "Ana",
    consent:
      "Acepto que Estudio Colibrí me envíe este informe y me contacte en relación con él. Puedo darme de baja en cualquier momento.",
    submit: "Ver informe completo",
    submitting: "Preparando tu informe…",
    success: "¡Listo! Te hemos enviado el informe completo a tu email.",
    errors: {
      invalid: "Revisa el email: no parece válido.",
      consent: "Necesitamos tu consentimiento para enviarte el informe.",
      captcha_failed:
        "No hemos podido verificar que no eres un robot. Inténtalo de nuevo.",
      blocked:
        "No hemos podido procesar el envío. Espera unos segundos y vuelve a intentarlo.",
      analysis_failed:
        "No hemos podido recuperar el análisis. Vuelve a analizar tu web.",
      not_configured: `El envío no está disponible ahora mismo. Escríbenos a ${process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "hola@estudiocolibri.es"}.`,
      send_failed:
        "No hemos podido enviar el email. Inténtalo de nuevo en unos minutos.",
    },
  },
  disclaimer:
    "Diagnóstico automático basado en Google PageSpeed Insights (Lighthouse) y en el informe de experiencia de usuarios de Chrome (CrUX). Las pruebas automáticas detectan una parte de los problemas; una auditoría manual completa la evaluación.",
} as const;
