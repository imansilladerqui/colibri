import { describe, expect, it } from "vitest";
import { SITE } from "@/lib/constants";
import robots from "./robots";
import sitemap from "./sitemap";
import { GET as llms } from "./llms.txt/route";
import { GET as llmsFull } from "./llms-full.txt/route";

describe("robots.txt", () => {
  it("welcomes every crawler, AI ones by name, and points to the sitemap", () => {
    const { rules, sitemap: url } = robots();
    expect(rules).toEqual([
      { userAgent: "*", allow: "/" },
      {
        userAgent: expect.arrayContaining(["GPTBot", "ClaudeBot"]),
        allow: "/",
      },
    ]);
    expect(url).toBe(`${SITE.url}/sitemap.xml`);
  });
});

describe("sitemap.xml", () => {
  it("lists every public page once", () => {
    expect(sitemap().map((p) => p.url.replace(SITE.url, ""))).toEqual([
      "",
      "/diagnostico",
      "/hoteles/diagnostico",
      "/hoteles/comisiones",
      "/cookies",
    ]);
  });
});

describe("llms.txt", () => {
  it.each([
    ["short", llms],
    ["full", llmsFull],
  ])("serves the %s summary as Markdown", async (_, get) => {
    const response = get();
    expect(response.headers.get("content-type")).toBe(
      "text/markdown; charset=utf-8",
    );
    expect(await response.text()).toMatch(new RegExp(`^# ${SITE.name}`));
  });
});
