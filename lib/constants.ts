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

/** Header and footer links. /diagnostico stays reachable by its URL only. */
export const NAV: readonly { id: string; label: string }[] = [
  { id: "estudio", label: "Estudio" },
  { id: "proyectos", label: "Proyectos" },
  { id: "servicios", label: "Servicios" },
  { id: "contacto", label: "Contacto" },
] as const;

export const HERO = {
  eyebrow: "Estudio de productos digitales · Barcelona",
  headline: "Creamos productos",
  headlineAccent: "que escalan.",
  tagline:
    "Convertimos tu idea en un producto digital que tus clientes usan y recomiendan.",
  ctaContact: "Iniciar proyecto",
} as const;

/** Toggle that stops the holiday animations. */
export const ESTUDIO = {
  label: "01 — Estudio",
  heading: "Pensamos, diseñamos, construimos",
  summary:
    "Somos un estudio senior de Barcelona. Llevamos tu web o tu app de la idea al lanzamiento con un único equipo: sin intermediarios, sin sorpresas.",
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

export const PROYECTOS = {
  label: "02 — Proyectos",
  heading: "Cada sector, su producto",
  intro:
    "Lo que funciona en un ecommerce no sirve en una fintech. Diseñamos pensando en cómo trabaja tu sector y en lo que esperan tus clientes.",
  /** Before the number of the sector on show, e.g. "Sector 03 / 08". */
  counter: "Sector",
  items: [
    {
      id: "hospitality",
      title: "Turismo y hostelería",
      tagline: "Reservas sin fricción y experiencias que se recuerdan.",
    },
    {
      id: "automotive",
      title: "Movilidad",
      tagline: "Flotas, rutas y seguimiento de cada vehículo desde el móvil.",
    },
    {
      id: "logistics",
      title: "Logística",
      tagline:
        "Envíos, almacenes y clientes conectados en una sola plataforma.",
    },
    {
      id: "retail",
      title: "Ecommerce",
      tagline: "Tiendas rápidas que convierten, online y en tienda física.",
    },
    {
      id: "entertainment",
      title: "Entretenimiento",
      tagline: "Contenido y comunidades que hacen volver a tu audiencia.",
    },
    {
      id: "construction",
      title: "Construcción",
      tagline:
        "Obras, equipos y presupuestos bajo control, desde la oficina o la obra.",
    },
    {
      id: "fintech",
      title: "Fintech",
      tagline: "Pagos claros, seguros y listos para auditar.",
    },
    {
      id: "saas",
      title: "SaaS y plataformas",
      tagline: "Productos B2B que crecen con cada cliente nuevo.",
    },
  ],
} as const;

export const SERVICIOS = {
  label: "03 — Servicios",
  heading: "De la idea al lanzamiento, y después",
  intro: "Un solo equipo en cada paso: no tienes que coordinar a nadie más.",
  items: [
    {
      id: "strategy",
      step: "Estrategia",
      title: "Estrategia y discovery",
      description:
        "Entendemos tu negocio y a tus usuarios, y decidimos qué construir primero antes de diseñar una sola pantalla.",
    },
    {
      id: "design",
      step: "Diseño",
      title: "UX y diseño visual",
      description:
        "Interfaces que se entienden al instante, coherentes con tu marca y listas para desarrollar.",
    },
    {
      id: "product",
      step: "Desarrollo",
      title: "Desarrollo de producto",
      description:
        "Construimos el producto completo: apps web, plataformas y los sistemas que las sostienen.",
    },
    {
      id: "mobile",
      step: "Apps",
      title: "Apps para iOS y Android",
      description:
        "Apps con sensación nativa en los dos sistemas, con el mismo cuidado que en la web.",
    },
    {
      id: "launch",
      step: "Lanzamiento",
      title: "Lanzamiento y entrega",
      description:
        "Pruebas, puesta en marcha y una entrega clara, para que lances sin sustos.",
    },
    {
      id: "growth",
      step: "Crecer",
      title: "Crecimiento y evolución",
      description:
        "Seguimos contigo después del lanzamiento: nuevas funciones, nuevos mercados y un producto que mejora con datos.",
    },
  ],
} as const;

const CONTACT_LEAD = "Cuéntanos qué quieres construir.";
const CONTACT_REST =
  "10 años haciendo producto en empresas como Warner Bros., Socios.com o Leboncoin.";

export const CONTACTO = {
  label: "04 — Contacto",
  heading: "Construyamos algo",
  introLead: CONTACT_LEAD,
  introRest: CONTACT_REST,
  intro: `${CONTACT_LEAD} ${CONTACT_REST}`,
  /**
   * Where the founder built products before the studio. It is the team's
   * experience, not the studio's client list: keep the wording that way.
   */
  experience: {
    label: "Experiencia del equipo",
    items: [
      { name: "Warner Bros.", note: "catálogo de TV para todo el mundo" },
      { name: "Socios.com", note: "2,5 M de fans" },
      { name: "Leboncoin", note: "30 M+ visitas al mes" },
      { name: "Qmenta", note: "imagen médica, Cleveland Clinic" },
      { name: "BID", note: "Banco Interamericano de Desarrollo" },
      { name: "5 MVPs", note: "con founders de startups" },
    ],
  },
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
  /** The form reads as a sentence the visitor completes. */
  sentence: {
    hello: "Hola, me llamo",
    email: ", mi email es",
    project: "y quiero construir",
    namePlaceholder: "tu nombre",
    emailPlaceholder: "tu@email.com",
    projectPlaceholder: "la app que mi negocio necesita…",
    instagram: "O escríbenos por Instagram",
  },
} as const;

/** Scroll chapters of the home page, in order (ids match the nav hashes). */
export const CHAPTERS = {
  label: "Capítulos",
  /** Tells the visitor the page moves by scrolling. */
  scrollHint: "Desliza para seguir",
  items: [
    { id: "inicio", label: "Inicio" },
    { id: "estudio", label: "Estudio" },
    { id: "proyectos", label: "Proyectos" },
    { id: "servicios", label: "Servicios" },
    { id: "contacto", label: "Contacto" },
  ],
} as const;

/**
 * Questions people ask search engines and AI assistants about a studio like
 * this one. Published in llms-full.txt; only facts stated on the site.
 */
export const FAQ = [
  {
    q: "¿Qué es Estudio Colibrí?",
    a: "Un estudio senior de productos digitales en Barcelona. Diseñamos, desarrollamos y lanzamos webs, apps móviles y plataformas a medida, con un solo equipo de principio a fin.",
  },
  {
    q: "¿Qué servicios ofrece Estudio Colibrí?",
    a: "Estrategia y discovery, UX y diseño visual, desarrollo de producto (apps web, plataformas y los sistemas que las sostienen), apps para iOS y Android, lanzamiento y entrega, y acompañamiento a largo plazo para escalar el producto.",
  },
  {
    q: "¿Dónde está Estudio Colibrí y con quién trabaja?",
    a: "Estamos en Barcelona y trabajamos con empresas de toda España: startups y negocios consolidados, tanto en productos nuevos como en proyectos de escalado.",
  },
  {
    q: "¿En qué sectores tiene experiencia?",
    a: "Turismo y hostelería, movilidad, logística, ecommerce, entretenimiento, construcción, fintech y SaaS B2B.",
  },
  {
    q: "¿Cuánta experiencia tiene el equipo?",
    a: "Llevamos 10 años construyendo productos web y móviles.",
  },
  {
    q: "¿Puedo saber gratis si mi web está perdiendo clientes?",
    a: "Sí. Nuestro diagnóstico web gratuito analiza en unos 30 segundos la velocidad, la accesibilidad y el SEO técnico de tu web, con datos de Google PageSpeed y de usuarios reales de Chrome, y te dice qué mejorar. No hace falta registrarse.",
  },
  {
    q: "¿Cómo empiezo un proyecto con Estudio Colibrí?",
    a: `Escríbenos desde el formulario de la web o a ${SITE.email} y cuéntanos tu producto. Te respondemos para hablar de él.`,
  },
] as const;

export const DIAGNOSTICO = {
  /** Back link to the home page, at the top of /diagnostico. */
  homeLink: {
    label: "Inicio",
    aria: "Volver a la página de inicio de Estudio Colibrí",
  },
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
    rate_limited:
      "Has llegado al máximo de análisis gratuitos. Escríbenos y lo miramos contigo.",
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

/** /hoteles/comisiones: commission calculator for small hotels (not in the nav). */
export const CALCULADORA_COMISIONES = {
  path: "/hoteles/comisiones",
  meta: {
    title: "Calculadora de comisiones de Booking y Expedia",
    description:
      "Calcula cuánto paga tu hotel cada año en comisiones a Booking, Expedia y otros portales, y cuánto recuperarías vendiendo más en directo.",
  },
  hero: {
    eyebrow: "Calculadora gratuita · Para hoteles independientes",
    headline: "¿Cuánto le pagas",
    headlineAccent: "a los portales cada año?",
    tagline:
      "Elige tu portal, pon los datos de tu hotel y mira, en euros, cuánto se va en comisiones y cuánto podrías recuperar.",
  },
  portalLabel: "¿De qué portal te llegan más reservas?",
  portalHint:
    "Booking y Expedia no publican su comisión: cada hotel tiene la suya en su contrato. Ponemos la habitual; si conoces la tuya, cámbiala.",
  fields: {
    habitaciones: { label: () => "Habitaciones", suffix: "" },
    tarifa: { label: () => "Tarifa media por noche", suffix: "€" },
    ocupacion: { label: () => "Ocupación anual", suffix: "%" },
    cuotaOta: { label: () => "Reservas que llegan por portales", suffix: "%" },
    comision: { label: () => "Comisión media del portal", suffix: "%" },
    costeDirecto: {
      label: () => "Coste de la venta directa",
      suffix: "%",
      hint: "Pasarela de pago y anuncios",
    },
  },
  /** Shown under a number field while its value is outside the limits. */
  outOfRange: (min: number, max: number, suffix?: string) =>
    `Entre ${min} y ${max}${suffix ? ` ${suffix}` : ""}: usamos el límite más cercano.`,
  results: {
    yearly: (portal: string) => `Pagas a ${portal} al año`,
    monthly: "Al mes",
    nights: (n: string, portal: string) =>
      `Trabajáis unas ${n} noches al año solo para pagar a ${portal}.`,
    sliderLabel: (portal: string) =>
      `Puntos que pasarías de ${portal} a venta directa`,
    saving: (points: number) =>
      `Pasando ${points} puntos a venta directa recuperaríais`,
    savingSuffix: "al año",
    revenue: (euros: string) =>
      `Sobre unos ingresos de habitación de ${euros} al año.`,
  },
  lead: {
    heading: "¿Quieres el cálculo con tus reservas reales?",
    text: "Te lo hacemos gratis con el export de reservas de tu PMS, y te enseñamos de dónde sale cada euro. Déjanos tus datos y te escribimos.",
    submit: "Pedir mi cálculo real",
    success:
      "¡Recibido! Te escribimos en menos de 24 horas laborables para pedirte el export de reservas.",
    consent:
      "Acepto que Estudio Colibrí me contacte en relación con este cálculo. Puedo darme de baja en cualquier momento.",
  },
  disclaimer:
    "Estimación orientativa con los datos que introduces. El cálculo se hace en tu navegador: solo nos llegan tus datos si nos pides el cálculo real.",
} as const;

/** /hoteles/diagnostico: direct-booking check of a hotel's website (not in the nav). */
/** Cloudflare Turnstile (invisible anti-bot check) states shown to visitors. */
export const CAPTCHA = {
  checking: "Comprobando…",
  unavailable:
    "No hemos podido comprobar que no eres un robot. Vuelve a pulsar el botón o recarga la página. Si la has abierto desde Instagram, ábrela en Safari o Chrome (menú ··· → Abrir en el navegador).",
};

export const DIAGNOSTICO_HOTEL = {
  path: "/hoteles/diagnostico",
  meta: {
    title: "Diagnóstico de reservas directas para hoteles",
    description:
      "Analiza gratis la web de tu hotel: motor de reservas, botón de reservar, ventaja de reservar directo, velocidad en el móvil y datos para Google.",
  },
  hero: {
    eyebrow: "Diagnóstico gratuito · Para hoteles independientes",
    headline: "¿Por qué no te",
    headlineAccent: "reservan directo?",
    tagline:
      "Pon la web de tu hotel y te decimos qué está mandando a tus huéspedes a los portales.",
  },
  form: {
    inputLabel: "Web de tu hotel",
    inputPlaceholder: "tuhotel.com",
    submit: "Analizar mi hotel",
    submitting: "Analizando…",
    trust: ["Gratis", "Medido en móvil", "Sin registro"],
  },
  progress: [
    "Abriendo la web de tu hotel…",
    "Buscando tu motor de reservas…",
    "Comprobando el botón de reservar…",
    "Mirando si se ve la ventaja de reservar directo…",
    "Midiendo la velocidad en un móvil…",
    "Revisando lo que Google sabe de tu hotel…",
    "Preparando tu informe…",
  ],
  progressNote: "Suele tardar entre 20 y 40 segundos.",
  errors: {
    invalid_url:
      "Esa dirección no parece válida. Prueba con algo como tuhotel.com",
    captcha_failed:
      "No hemos podido verificar que no eres un robot. Inténtalo de nuevo.",
    unreachable:
      "No hemos podido abrir esa web. Comprueba la dirección o que la web esté publicada.",
    protected:
      "Esa web tiene una protección contra bots y no permite que herramientas automáticas como la nuestra la analicen. Escríbenos y la revisamos a mano.",
    rate_limited:
      "Has llegado al máximo de análisis gratuitos. Escríbenos y lo miramos contigo.",
    failed: "Algo ha fallado durante el análisis. Inténtalo de nuevo.",
  },
  results: {
    eyebrow: "Reservas directas",
    scoreLabel: "Nota",
    ratings: {
      good: "Preparada para vender directo",
      "needs-improvement": "Pierde reservas directas",
      poor: "Manda tus huéspedes a los portales",
    },
    verdict: {
      good: "Tu web hace casi todo lo que necesita un huésped para reservar contigo. Queda afinar.",
      "needs-improvement":
        "Tu web tiene la base, pero hay huecos por los que tus huéspedes acaban reservando en un portal y pagas comisión.",
      poor: "Ahora mismo tu web empuja a tus huéspedes hacia los portales. Cada reserva que se va por ahí paga comisión.",
    },
    status: {
      ok: "Bien",
      warn: "Mejorable",
      bad: "Falta",
      unknown: "Sin datos",
    },
    tally: {
      bad: (n: number) => (n === 1 ? "falta" : "faltan"),
      warn: (n: number) => (n === 1 ? "mejorable" : "mejorables"),
      ok: () => "bien",
      aria: (bad: number, warn: number, ok: number) =>
        `${bad} puntos faltan, ${warn} son mejorables y ${ok} están bien`,
    },
    problems: "Lo que te está costando reservas",
    problemsEmpty:
      "No hemos encontrado nada que te esté costando reservas. Buen trabajo.",
    fine: "Lo que ya haces bien",
    again: "Analizar otra web",
  },
  checks: {
    motor: {
      title: "Motor de reservas propio",
      why: "Sin motor propio, la única forma de reservar es por un portal o por teléfono.",
      ok: (d?: string) =>
        `Tienes motor de reservas${d ? ` (${d})` : ""}: el huésped puede reservar en tu web.`,
      warn: () =>
        "Hay un botón de reservar, pero no reconocemos el motor. Lo revisamos contigo.",
      bad: (d?: string) =>
        d
          ? `Tu botón de reservar lleva a ${d}: cada reserva desde tu propia web paga comisión.`
          : "No encontramos forma de reservar en tu web.",
      unknown: () => "No hemos podido comprobarlo.",
    },
    reservar: {
      title: "Botón de reservar a la vista",
      why: "Si el huésped tiene que buscar dónde reservar, vuelve al portal donde te encontró.",
      ok: () => "Hay un botón de reservar en la página principal.",
      warn: () => "El único botón de reservar lleva a un portal.",
      bad: () => "No hay un botón de reservar en la página principal.",
      unknown: () => "No hemos podido comprobarlo.",
    },
    directo: {
      title: "Ventaja de reservar directo",
      why: "Desde 2024 Booking no puede obligarte a tener el mismo precio en tu web. Si eres más barato reservando directo, dilo bien grande.",
      ok: () =>
        "Tu web cuenta que reservar directo tiene ventaja (mejor precio, descuento o extras).",
      warn: () =>
        "No vemos que tu web diga que reservar directo es mejor. El huésped da por hecho que es igual que en el portal.",
      bad: () => "No vemos que tu web diga que reservar directo es mejor.",
      unknown: () => "No hemos podido comprobarlo.",
    },
    movil: {
      title: "Velocidad en el móvil",
      why: "La mayoría de las reservas empiezan en el móvil. Una web lenta pierde al huésped antes de que vea el precio.",
      ok: (d?: string) => `Tu web va rápida en el móvil (${d}/100).`,
      warn: (d?: string) =>
        `Tu web es mejorable en el móvil (${d}/100): algunos huéspedes se cansan de esperar.`,
      bad: (d?: string) =>
        `Tu web va lenta en el móvil (${d}/100): muchos huéspedes se van antes de verla.`,
      unknown: () =>
        "Google no ha podido medir la velocidad ahora mismo. La incluimos en el informe completo.",
    },
    google: {
      title: "Ficha de hotel para Google",
      why: "Los datos estructurados ayudan a Google a mostrar tu hotel con precio y enlace a tu web. Los enlaces gratuitos de Google Hotels dependen además de tu motor: lo revisamos contigo.",
      ok: () =>
        "Tu web le dice a Google que es un hotel, con datos estructurados.",
      warn: () =>
        "Tu web tiene datos estructurados, pero no se presenta como hotel.",
      bad: () =>
        "Tu web no tiene datos estructurados: Google tiene que adivinar qué eres.",
      unknown: () => "No hemos podido comprobarlo.",
    },
    portales: {
      title: "Enlaces que mandan a los portales",
      why: "Un enlace a un portal en tu propia web es un huésped que se va a pagar comisión.",
      ok: () => "Tu web no enlaza a Booking, Expedia ni otros portales.",
      warn: (d?: string) => `Tu web enlaza a ${d}.`,
      bad: (d?: string) =>
        `Tu web enlaza a ${d}: les estás mandando huéspedes que ya te habían encontrado.`,
      unknown: () => "No hemos podido comprobarlo.",
    },
    contacto: {
      title: "Teléfono o WhatsApp a un toque",
      why: "Muchos huéspedes quieren preguntar antes de reservar. Si no pueden, preguntan en el portal.",
      ok: (d?: string) =>
        `Se puede contactar a un toque${d ? ` por ${d}` : ""}.`,
      warn: () =>
        "No hay un enlace de teléfono ni de WhatsApp que se abra con un toque en el móvil.",
      bad: () => "No hay forma rápida de contactar.",
      unknown: () => "No hemos podido comprobarlo.",
    },
  },
  lead: {
    heading: "¿Lo revisamos contigo?",
    text: "Te enviamos el informe completo y te contamos qué arreglaríamos primero para que te reserven más en directo. Gratis y sin compromiso.",
    submit: "Quiero el informe completo",
    success:
      "¡Recibido! Te escribimos en menos de 24 horas laborables con el informe completo.",
    consent:
      "Acepto que Estudio Colibrí me contacte en relación con este diagnóstico. Puedo darme de baja en cualquier momento.",
  },
  disclaimer:
    "Diagnóstico automático de la página principal. Algunos motores de reservas se cargan después con JavaScript y no siempre los vemos: en el informe completo lo revisamos a mano.",
} as const;

/** Contact form shared by the hotel tools (calculadora, diagnóstico de hotel). */
export const HOTEL_LEAD_FORM = {
  hotelLabel: "Nombre del hotel",
  hotelPlaceholder: "Hotel Eixample",
  emailLabel: "Tu email",
  emailPlaceholder: "tu@hotel.com",
  nameLabel: "Tu nombre (opcional)",
  namePlaceholder: "Ana",
  phoneLabel: "Teléfono (opcional)",
  phonePlaceholder: "600 000 000",
  submitting: "Enviando…",
  errors: {
    invalid: "Revisa el email y el nombre del hotel.",
    consent: "Necesitamos tu consentimiento para contactarte.",
    captcha_failed:
      "No hemos podido verificar que no eres un robot. Inténtalo de nuevo.",
    blocked:
      "No hemos podido procesar el envío. Espera unos segundos y vuelve a intentarlo.",
    analysis_failed:
      "No hemos podido recuperar el análisis. Vuelve a analizar tu web.",
    send_failed: `No hemos podido enviar tus datos. Escríbenos a ${process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "hola@estudiocolibri.es"}.`,
  },
} as const;

/** The 404 page (app/not-found.tsx): the hummingbird has come apart. */
export const NOT_FOUND = {
  meta: { title: "Página no encontrada" },
  eyebrow: "Error 404",
  headline: "Esta página",
  headlineAccent: "se ha ido volando.",
  tagline:
    "El enlace está roto o la página ya no existe. Vuelve al inicio y el colibrí se recompone.",
  ctaHome: "Volver al inicio",
  alternatives: {
    label: "O, si buscabas algo concreto:",
    links: [
      { href: "/diagnostico", label: "Analiza tu web gratis" },
      { href: "/#contacto", label: "Cuéntanos tu proyecto" },
    ],
  },
} as const;
