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
        // The whole site, a little under today's numbers: CI fails if coverage
        // really drops. Raise them as tests are added.
        lines: 68,
        functions: 58,
        branches: 70,
        statements: 68,
        // The tools and everything that sends a lead
        "{app/actions,components/{calculadora,diagnostico,hoteles},lib/{calculadora,diagnostico,hoteles,seo}}/**":
          { lines: 80, functions: 80, branches: 75, statements: 80 },
      },
    },
  },
});
