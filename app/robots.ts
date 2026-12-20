import type { MetadataRoute } from "next";
import { SITE } from "@/lib/constants";

/**
 * AI assistants and AI search engines, named so it is explicit that they are
 * welcome: being read by them is how the studio shows up in their answers.
 */
const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Bingbot",
  "DuckAssistBot",
  "Meta-ExternalAgent",
  "MistralAI-User",
  "CCBot",
];

const robots = (): MetadataRoute.Robots => ({
  rules: [
    { userAgent: "*", allow: "/" },
    { userAgent: AI_CRAWLERS, allow: "/" },
  ],
  sitemap: `${SITE.url}/sitemap.xml`,
  host: SITE.url,
});

export default robots;
