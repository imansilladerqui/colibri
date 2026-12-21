import {
  CALCULADORA_COMISIONES,
  CONTACTO,
  DIAGNOSTICO,
  DIAGNOSTICO_HOTEL,
  ESTUDIO,
  FAQ,
  HERO,
  PROYECTOS,
  SEO,
  SERVICIOS,
  SITE,
} from "@/lib/constants";

/*
 * llms.txt (https://llmstxt.org): a plain Markdown summary of the site for AI
 * assistants and AI search engines, built from the same copy as the pages.
 */

const list = (items: readonly { title: string; text: string }[]) =>
  items.map((i) => `- **${i.title}**: ${i.text}`).join("\n");

const faq = () => FAQ.map((f) => `### ${f.q}\n\n${f.a}`).join("\n\n");

/** Short version: who we are and where to read more. */
export const buildLlmsTxt = () =>
  `# ${SITE.name}

> ${SEO.home.description}

${ESTUDIO.summary} ${HERO.tagline}

- Ubicación: ${SITE.location}
- Experiencia: ${ESTUDIO.stats[0].value} (${ESTUDIO.stats[0].label.toLowerCase()})
- Contacto: ${SITE.email}
- Instagram: ${SITE.instagram.url}

## Páginas

- [Inicio](${SITE.url}/): el estudio, sectores, servicios y contacto.
- [${DIAGNOSTICO.meta.title}](${SITE.url}/diagnostico): ${DIAGNOSTICO.meta.description}
- [${DIAGNOSTICO_HOTEL.meta.title}](${SITE.url}${DIAGNOSTICO_HOTEL.path}): ${DIAGNOSTICO_HOTEL.meta.description}
- [${CALCULADORA_COMISIONES.meta.title}](${SITE.url}${CALCULADORA_COMISIONES.path}): ${CALCULADORA_COMISIONES.meta.description}
- [Contacto](${SITE.url}/#contacto): ${CONTACTO.intro}

## Servicios

${list(SERVICIOS.items.map((i) => ({ title: i.title, text: i.description })))}

## Optional

- [Información completa](${SITE.url}/llms-full.txt): sectores, servicios y preguntas frecuentes.
`;

/** Long version: everything an assistant needs to answer about the studio. */
export const buildLlmsFullTxt = () =>
  `# ${SITE.name}

> ${SEO.home.description}

## ${ESTUDIO.heading}

${ESTUDIO.summary}

${ESTUDIO.stats.map((s) => `- ${s.value}: ${s.label}`).join("\n")}

## ${PROYECTOS.heading}

${PROYECTOS.intro}

${list(PROYECTOS.items.map((i) => ({ title: i.title, text: i.tagline })))}

## ${SERVICIOS.heading}

${SERVICIOS.intro}

${list(SERVICIOS.items.map((i) => ({ title: i.title, text: i.description })))}

## ${DIAGNOSTICO.meta.title}

${DIAGNOSTICO.meta.description} ${DIAGNOSTICO.hero.tagline}

Enlace: ${SITE.url}/diagnostico

## ${DIAGNOSTICO_HOTEL.meta.title}

${DIAGNOSTICO_HOTEL.meta.description} ${DIAGNOSTICO_HOTEL.hero.tagline}

Enlace: ${SITE.url}${DIAGNOSTICO_HOTEL.path}

## ${CALCULADORA_COMISIONES.meta.title}

${CALCULADORA_COMISIONES.meta.description} ${CALCULADORA_COMISIONES.hero.tagline}

Enlace: ${SITE.url}${CALCULADORA_COMISIONES.path}

## Preguntas frecuentes

${faq()}

## Contacto

${CONTACTO.intro}

- Email: ${SITE.email}
- Formulario: ${SITE.url}/#contacto
- Instagram: ${SITE.instagram.url}
- Ubicación: ${SITE.location}
`;
