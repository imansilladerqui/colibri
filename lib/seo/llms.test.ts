import { describe, expect, it } from "vitest";
import {
  CALCULADORA_COMISIONES,
  DIAGNOSTICO_HOTEL,
  FAQ,
  SERVICIOS,
  SITE,
} from "@/lib/constants";
import { buildLlmsFullTxt, buildLlmsTxt } from "./llms";

describe("llms.txt", () => {
  const txt = buildLlmsTxt();

  it("follows the llmstxt.org shape: title, summary, link lists", () => {
    expect(txt.startsWith(`# ${SITE.name}\n\n> `)).toBe(true);
    expect(txt).toContain("## Servicios");
    expect(txt).toContain(`${SITE.url}/diagnostico`);
    expect(txt).toContain(`${SITE.url}/llms-full.txt`);
  });

  it("lists every service and the contact email", () => {
    SERVICIOS.items.forEach((s) => expect(txt).toContain(s.title));
    expect(txt).toContain(SITE.email);
  });
});

describe("llms-full.txt", () => {
  it("describes the hotel tools with their links", () => {
    const full = buildLlmsFullTxt();
    [DIAGNOSTICO_HOTEL, CALCULADORA_COMISIONES].forEach((tool) => {
      expect(full).toContain(`## ${tool.meta.title}`);
      expect(full).toContain(`${SITE.url}${tool.path}`);
    });
  });

  it("answers every frequent question", () => {
    const full = buildLlmsFullTxt();
    FAQ.forEach((f) => {
      expect(full).toContain(`### ${f.q}`);
      expect(full).toContain(f.a);
    });
  });
});
