import { describe, expect, it } from "vitest";
import { SITE } from "@/lib/constants";
import {
  buildDiagnosticoJsonLd,
  buildSiteJsonLd,
  serializeJsonLd,
} from "./json-ld";

describe("buildSiteJsonLd", () => {
  const [org, website] = buildSiteJsonLd()["@graph"];

  it("describes the studio as a Barcelona professional service", () => {
    expect(org["@type"]).toBe("ProfessionalService");
    expect(org.name).toBe(SITE.name);
    expect(org.url).toBe(SITE.url);
    expect(org.address).toMatchObject({
      addressLocality: "Barcelona",
      addressCountry: "ES",
    });
    expect(org.knowsAbout).toContain("Desarrollo de producto");
  });

  it("links the website to the organization", () => {
    expect(website.publisher).toEqual({ "@id": org["@id"] });
  });

  it("links the public profiles, including Instagram", () => {
    expect(org.sameAs).toContain("https://www.instagram.com/estudio.colibri/");
  });
});

describe("buildDiagnosticoJsonLd", () => {
  it("describes a free web app provided by the studio", () => {
    const app = buildDiagnosticoJsonLd();
    const [org] = buildSiteJsonLd()["@graph"];
    expect(app["@type"]).toBe("WebApplication");
    expect(app.url).toBe(`${SITE.url}/diagnostico`);
    expect(app.offers.price).toBe("0");
    expect(app.provider).toEqual({ "@id": org["@id"] });
  });
});

describe("serializeJsonLd", () => {
  it("escapes < so the script tag cannot be closed early", () => {
    const json = serializeJsonLd({
      text: "</script><script>alert(1)</script>",
    });
    expect(json).not.toContain("</script>");
    expect(JSON.parse(json).text).toBe("</script><script>alert(1)</script>");
  });
});
