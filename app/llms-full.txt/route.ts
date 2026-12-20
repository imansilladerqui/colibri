import { buildLlmsFullTxt } from "@/lib/seo/llms";

// Built once at build time from the site copy.
export const dynamic = "force-static";

export const GET = () =>
  new Response(buildLlmsFullTxt(), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
