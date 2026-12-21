import { describe, expect, it } from "vitest";
import {
  CALCULADORA_COMISIONES,
  DIAGNOSTICO_HOTEL,
  SITE,
} from "@/lib/constants";
import {
  buildCalculadoraJsonLd,
  buildDiagnosticoJsonLd,
  buildHotelDiagnosticoJsonLd,
  buildSiteJsonLd,
  serializeJsonLd,
} from "./json-ld";

describe("buildSiteJsonLd", () => {
  const [org, website, home] = buildSiteJsonLd()["@graph"];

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

  it("offers each service and names the sectors it knows", () => {
    expect(org.hasOfferCatalog.itemListElement).toHaveLength(6);
    expect(org.knowsAbout).toContain("Fintech");
    expect(org.contactPoint.email).toBe(SITE.email);
  });

  it("describes the home page as about the studio", () => {
    expect(home["@type"]).toBe("WebPage");
    expect(home.about).toEqual({ "@id": org["@id"] });
    expect(home.isPartOf).toEqual({ "@id": website["@id"] });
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

describe("hotel tools", () => {
  it("describes both hotel tools as free web apps at their own URLs", () => {
    const [org] = buildSiteJsonLd()["@graph"];
    const cases = [
      { app: buildHotelDiagnosticoJsonLd(), tool: DIAGNOSTICO_HOTEL },
      { app: buildCalculadoraJsonLd(), tool: CALCULADORA_COMISIONES },
    ];
    cases.forEach(({ app, tool }) => {
      expect(app.url).toBe(`${SITE.url}${tool.path}`);
      expect(app.name).toBe(tool.meta.title);
      expect(app.offers.price).toBe("0");
      expect(app.provider).toEqual({ "@id": org["@id"] });
    });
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
