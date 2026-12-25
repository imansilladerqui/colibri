# Testing plan

## Goals

The diagnosis is a lead magnet: if it breaks, leads are lost silently. Tests protect, in order:

1. **Lead capture**: the email unlocks the report and the lead reaches at least one channel (email, Telegram, Brevo).
2. **Scoring**: the score and the issue list shown to visitors are correct and stable across Lighthouse versions.
3. **Abuse protection**: private URLs, bots and fast submissions are rejected.
4. **UI flow**: URL → progress → preview → email gate → full report.

## Layers

| Layer       | Tool                                | Where                      | Runs                |
| ----------- | ----------------------------------- | -------------------------- | ------------------- |
| Unit        | Vitest (Node)                       | `lib/**/*.test.ts`         | Every push / PR     |
| Integration | Vitest + mocked modules             | `app/actions/*.test.ts`    | Every push / PR     |
| Component   | Vitest + Testing Library (jsdom)    | `components/**/*.test.tsx` | Every push / PR     |
| Static      | Prettier, ESLint, `tsc --noEmit`    | whole repo                 | Every push / PR     |
| Build       | `next build`                        | whole app                  | Every push / PR     |
| E2E (next)  | Playwright against a Vercel preview | `e2e/` (to add)            | PRs, after deploy   |
| Manual      | Real PageSpeed + Resend + Telegram  | Vercel preview             | Before big releases |

No test calls a real external service: `fetch` and the Resend SDK are mocked. External APIs are covered by the manual checklist below.

## What is covered

- `lib/diagnostico/url.ts`: normalization; rejects localhost, IPs, private ranges, `.local`/`.internal`, credentials, non-HTTP schemes, very long URLs.
- `lib/diagnostico/psi.ts`:
  - Category scores, weighted overall score (with and without real-user data).
  - CrUX thresholds, Spanish formatting, origin fallback.
  - Issue ranking: savings-based for speed; Lighthouse weights for accessibility/SEO; deduplication; ignores metric/hidden audits and zero-savings insights (Lighthouse 13).
  - PageSpeed request (mobile, `locale=es`, categories, key), 1 h cache and expiry, error mapping (429 → quota, document errors → unreachable), production without key, `PSI_MOCK`.
- `lib/antispam.ts`: honeypot, timing, Turnstile verification (configured / not configured / Cloudflare down).
- `lib/diagnostico/email.ts`: recipients and reply-to, `LEADS_INBOX_EMAIL`, HTML escaping, partial failures.
- `lib/diagnostico/telegram.ts`, `brevo.ts`: payloads, list ID parsing, retry without unknown attributes, never throw.
- `app/actions/diagnostico.ts`: preview only exposes 3 issues, input validation, consent, honeypot, server re-reads the analysis, lead unlocks if any channel captured it, dev vs production without Resend.
- Components: URL form, email gate (consent, errors, honeypot), results (areas, CrUX, EAA note, gating), full app flow.

Coverage covers the whole site. Threshold (enforced in CI, `vitest.config.mts`): 90 % of lines, statements, functions and branches, both for the whole site and for the tools and server actions on their own.

- Pages (`app/pages.test.tsx`), `robots.txt`, `sitemap.xml` and `llms*.txt` (`app/crawlers.test.ts`).
- `lib/analytics/gtm.ts`: name and fields of every GTM event; nothing is sent without consent.
- `components/plumas/plumas.test.tsx`: the home's chapters by wheel, keyboard, links and focus; the bird; reduced motion. GSAP is real with a fake clock; only `ScrollTrigger` is replaced, because jsdom has no layout. Touch gestures and what fits on each screen are checked by hand in a browser.
- `components/hoteles/forms-captcha.test.tsx`: the three lead forms with Turnstile on.

- `app/actions/contact.ts`: email sent to the studio, validation, honeypot, timing, captcha, missing settings, Resend errors.

## Commands

```bash
pnpm test               # once
pnpm test:watch         # while developing
pnpm test:coverage      # with thresholds; HTML report in coverage/
pnpm typecheck
```

## Conventions

- Tests live next to the code: `foo.ts` → `foo.test.ts`.
- Logic tests run in Node. Component tests start with `// @vitest-environment jsdom` and import `@/tests/setup-dom`.
- Build data with `tests/fixtures/psi.ts` (`psiResponse`, `report`, `preview`, `issue`) instead of large JSON files.
- Env vars: `vi.stubEnv`; globals: `vi.stubGlobal`. Both are reset after each test.
- When Lighthouse changes (new audit ids, groups), add a case to `psi.test.ts` with the new shape before changing `buildIssues`.

## CI and deploys

- `.github/workflows/ci.yml` runs on every PR and on pushes to `main`. The `Quality and build` job runs Prettier, ESLint, `tsc`, Vitest with coverage and `next build`; all of them run even if one fails.
- On PRs it also runs Lighthouse on three pages (`.lighthouserc.json`, warnings only), posts a quality report as a comment (`.github/scripts/pr-report.mjs`) and suggests ESLint and Prettier fixes on the changed lines.
- Vercel's Git integration deploys: every merge to `main` goes to production, PRs get a preview. It does not wait for the CI run on `main`, so `main` is protected: a PR merges only when `Quality and build` passes on top of the latest `main`.
- Actions are pinned to a commit. Dependabot (`.github/dependabot.yml`) opens weekly PRs to update them and the npm packages.

## Next steps

1. **E2E with Playwright** on the preview URL: run with `PSI_MOCK=1` and no Resend key, check the full flow and that `/diagnostico` assets load under the base path. Add a separate smoke test through `www.estudiocolibri.es/diagnostico` after production deploys.
2. **Accessibility**: `@axe-core/playwright` on the landing and results pages.
3. **Contract check**: a weekly scheduled job that runs one real PageSpeed analysis and fails if the response shape changes (new Lighthouse version).

## Manual checklist (before big releases)

- [ ] Analyze a real site on the preview: score and issues look right.
- [ ] Unlock with your own email: report arrives, lead arrives in the inbox, contact appears in the Brevo list.
- [ ] Lead arrives in Telegram.
- [ ] Through the main domain (`/diagnostico`): styles, fonts and the form work.
