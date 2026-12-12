import { describe, expect, it } from "vitest";
import { SITE } from "@/lib/constants";
import { buildSiteJsonLd, serializeJsonLd } from "./json-ld";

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

  it("includes sameAs only when there are profiles", () => {
    expect("sameAs" in org).toBe(SITE.sameAs.length > 0);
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
