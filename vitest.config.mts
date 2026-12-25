import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname),
      // `server-only` throws outside a React Server environment; it is a no-op guard in tests.
      "server-only": path.resolve(
        import.meta.dirname,
        "tests/stubs/server-only.ts",
      ),
    },
  },
  test: {
    // Logic runs in Node; component tests opt into jsdom with `// @vitest-environment jsdom`.
    environment: "node",
    include: ["**/*.test.{ts,tsx}", ".github/scripts/*.test.mjs"],
    exclude: ["node_modules", ".next"],
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
    coverage: {
      provider: "v8",
      include: ["{app,components,lib}/**/*.{ts,tsx}"],
      exclude: ["lib/diagnostico/mock.ts", "**/*.test.*"],
      reporter: ["text", "html", "lcov", "json-summary"],
      // The PR report needs the numbers most when a test fails.
      reportOnFailure: true,
      thresholds: {
        // The whole site. The PR report shows green from 90 %.
        lines: 90,
        functions: 90,
        branches: 90,
        statements: 90,
        // The tools and everything that sends a lead, on their own: the rest
        // of the site cannot make up for them.
        "{app/actions,components/{calculadora,diagnostico,hoteles},lib/{calculadora,diagnostico,hoteles,seo}}/**":
          { lines: 90, functions: 90, branches: 90, statements: 90 },
      },
    },
  },
});
