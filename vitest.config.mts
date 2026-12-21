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
    include: ["**/*.test.{ts,tsx}"],
    exclude: ["node_modules", ".next"],
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
    coverage: {
      provider: "v8",
      include: [
        "lib/diagnostico/**",
        "lib/seo/**",
        "lib/analytics/consent.ts",
        "components/analytics/cookie-consent.tsx",
        "app/actions/diagnostico.ts",
        "components/diagnostico/**",
        "lib/calculadora/**",
        "app/actions/calculadora.ts",
        "components/calculadora/**",
        "lib/hoteles/**",
        "lib/rate-limit.ts",
        "app/actions/hotel-diagnostico.ts",
        "components/hoteles/**",
      ],
      exclude: ["lib/diagnostico/mock.ts", "**/*.test.*"],
      reporter: ["text", "html", "lcov"],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 75,
        statements: 80,
      },
    },
  },
});
