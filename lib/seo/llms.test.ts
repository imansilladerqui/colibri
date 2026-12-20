import { describe, expect, it } from "vitest";
import { FAQ, SERVICIOS, SITE } from "@/lib/constants";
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
  it("answers every frequent question", () => {
    const full = buildLlmsFullTxt();
    FAQ.forEach((f) => {
      expect(full).toContain(`### ${f.q}`);
      expect(full).toContain(f.a);
    });
  });
});
