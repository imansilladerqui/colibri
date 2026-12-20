<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Estudio Colibrí — agent rules

## Project

- Marketing site for **Estudio Colibrí** (digital products studio, Barcelona). Single-page app: the home is `Plumas` (`components/plumas/`), a sticky stage where the logo's 13 colour layers recompose while scrolling (GSAP ScrollTrigger). Five chapters, `inicio` → `estudio` → `proyectos` → `servicios` → `contacto`: each scroll gesture (wheel, swipe, arrow keys) moves one chapter, which then holds for a moment. Their ids sit on scroll bands, and `setSectionNavigator` (`lib/scroll.ts`) lets `scrollToSection` land on a chapter with the same GTM tracking. The home has no header. Copy in `CHAPTERS`, `HERO`, `ESTUDIO`, … and the contact sentence in `CONTACTO.sentence`.
- UI copy is **Spanish** and lives in `lib/constants.ts` (`SITE`, `HERO`, `NAV`, `ESTUDIO`, etc.). Do not invent marketing copy in components; add or change strings in constants.
- In-page nav uses hash sections (`#estudio`, `#proyectos`, …). Use `scrollToSection` from `lib/scroll.ts` and `NavLink` with `gtmLocation` where tracking applies — do not add full page routes unless explicitly requested. Exception: `/diagnostico` (`app/diagnostico/page.tsx`), the free website diagnosis lead magnet.

## Code style

- Use **`export const` arrow functions** for components and helpers (no `function` declarations in app code).
- Merge classes with `cn()` from `lib/utils.ts`. Prefer existing UI primitives (`Button`, `NavLink`) over new one-offs. The home has no cards or boxed sections: text floats over the cream.
- Client components need `"use client"` only when they use hooks, browser APIs, or event handlers. Keep server actions in `app/actions/`.

## Design & assets

- Brand tokens are CSS variables in `app/globals.css` (`--accent` coral, `--foreground` teal, cream background). Use semantic Tailwind classes (`text-muted`, `bg-surface`, `glass`) — avoid hard-coded hex in components.
- Logo is **`HummingbirdIcon`** / `Logo` (`components/ui/`), inline SVG — not `<img>` and not CSS `background-image`. Favicon: `public/hummingbird.svg`.

## Holiday themes (Navidad, Año Nuevo, Reyes)

- Behind `SEASONAL_FLAG` (`lib/feature-flags.ts`), evaluated with the browser's date and time. Date logic in `lib/seasonal.ts`, only on the home's first and last chapters, drawn in `components/seasonal/season-decor.tsx`: Santa hat (Navidad), fireworks (Año Nuevo), the star of Bethlehem (Reyes). No greetings or countdown, styles in `app/seasonal.css`.
- Visitors only get their own clock: no URL or storage overrides. To preview in `pnpm dev`, use `SEASONAL_FLAG.test` (ignored in production).

## Analytics (GTM)

- GTM is optional via `NEXT_PUBLIC_GTM_ID`. All tracking goes through `lib/analytics/gtm.ts` (`trackCtaClick`, `trackNavigationClick`, `trackContactForm*`, etc.).
- New CTAs or nav actions: call the matching `track*` helper or add `data-gtm-event` / `data-gtm-name` / `data-gtm-location` for `GtmTracker` delegation. Do not embed raw `gtag` or duplicate GTM snippets.

## Contact & env

- Contact form: `sendContactEmail` server action + honeypot in `lib/contact-antispam.ts`. Both forms check Turnstile with `lib/turnstile.ts`, which rejects everything in production when `TURNSTILE_SECRET_KEY` is missing. Security headers live in `next.config.ts`. Document new env vars in `.env.example` only; never commit `.env.local` or secrets.

## Diagnóstico (`/diagnostico`)

- Logic in `lib/diagnostico/` (PageSpeed, scoring, Resend, Telegram, Brevo, antispam), server actions in `app/actions/diagnostico.ts`, UI in `components/diagnostico/`, copy in `DIAGNOSTICO` (`lib/constants.ts`).
- Leads go to the studio inbox (Resend), Brevo (list `BREVO_LIST_ID`) and Telegram (`TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID`, bot @colibriagencybot). The bot only sends; it cannot message a chat until someone writes to it first.
- Tests: Vitest + Testing Library next to the code (`*.test.ts(x)`); run `pnpm test`. See `TESTING.md`.
- **Pending (not set up yet):**
  - Booking a call (Cal.com / Calendly): on hold. The results page and the report email have no call offer.

## Scope

- Minimize diff scope. Do not reintroduce removed experiments (`CustomCursor`, `ScrollProgress`, old `/casos` routes) unless asked. Run `pnpm run build` and `pnpm test` after non-trivial changes.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
