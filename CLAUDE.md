# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

## What This Is

A personal portfolio website for Pristian Budi Dharmawan, built with Next.js 16 (App Router), React 19, TypeScript, three.js and GSAP. No database and no authentication. Deployed on Google Cloud Run.

The design and its reasons are in `docs/superpowers/specs/2026-12-02-portfolio-v5-solar-system-spec.md`.

---

## Gunawan Framework

This project uses the Gunawan agentic development framework. Before any substantive work, load foundation context in this order:

1. This file
2. `.gunawan/foundation/human-intent-os/`
3. `.gunawan/foundation/agent-foundation-os/`
4. `.gunawan/foundation/role-definition-os/[active-role]/`

**Current level: 0 (Born)** — update this line explicitly when promoting an agent.

Run the newborn gate (`.claude/skills/newborn-gate/SKILL.md`) before every workflow.

---

## Commands

```bash
npm run dev      # Start dev server (localhost:3000)
npm run build    # Production build
npm run start    # Serve production build
npm run lint     # Run ESLint (lint:fix applies fixes)
npm run format   # Run Prettier (format:check only checks)
npm run test     # Run Vitest once
```

Tests drive the rendered homepage like a visitor (`src/app/(pages)/home/__tests__/`). jsdom has no WebGL, so they run on the CSS fallback; check the 3D scene in a real browser, on a production build (`npm run build && npm run start`): some bugs exist only in minified code.

ESLint and Prettier follow the BJOO Platform repo's rules.

---

## Architecture

### Routing

`next.config.ts` redirects `/` to `/home`. `src/app/(pages)/home/page.tsx` is a server component that reads the contact links from environment variables and renders `HomepageClient.tsx`: one screen that does not scroll, with the solar system, its labels, the guide and the section panel.

`src/app/(pages)/play/page.tsx` is the game, Out of Orbit. The Sun, key 0 and one link on the homepage open it.

### Content

All copy lives in `src/contents/portfolio.ts` as typed data. Every fact must trace to the CV. `src/components/solar/SectionBody.tsx` renders each section in the panel.

### Planets and sections

`src/constants/solarSystem.ts` maps six planets, Mercury to Saturn, to the six sections. A planet's `id` is also its deep link (`/home#work`).

### Navigation

The open section lives in the URL hash, owned by `src/hooks/use-section-hash.ts`. Nothing else stores it, so deep links and Back work.

### The solar system

`src/lib/solar-system/` holds plain TypeScript, no React. `scene.ts` (three.js) and `flat.ts` (CSS, for browsers without WebGL) share the interface in `view.ts`. `SolarSystem.tsx` mounts one of them and falls back if the WebGL context is lost.

### Intro

`src/lib/intro.ts` decides before first paint whether the intro plays, and tracks its stage on `<html data-intro>`. The timeline is `src/lib/solar-system/intro.ts`. It plays once per session, on the dark theme only.

### The game

`src/lib/game/` holds plain TypeScript, no React:

- `engine.ts`: the rules, seeded and without graphics. `levels.ts` holds the tuning. The tests fly simulated pilots to check the balance.
- `session.ts`: the loop, controls, pausing, sound and best score. `src/components/game/` only shows what it reports.
- `view.ts`: three.js. `backdrop.ts` draws everything behind the fight into its own picture, so it can never cover the game.
- `ship.ts` and `HULL` in `engine.ts` describe the same outline: change them together.

### Styling

- Homepage styles: `src/css/home.css`; game styles: `src/css/game.css`
- Colour tokens for both themes: `src/css/style.css`, switched by `data-theme` on `<html>`
- Tailwind is used by the shadcn/ui components

### UI Components

`src/components/ui/` contains shadcn/ui components (New York style, Tabler icons). Add new components via `npx shadcn@latest add <component>` — do not hand-write them.

---

## Key Constraints

- `'use client'` is pushed to leaf components only
- The phone layout starts below 960px, in both `HomepageClient.tsx` and `home.css`
- Planet textures are CC BY 4.0: keep the Solar System Scope credit on the homepage and in the game
- Effects that build something expensive must not depend on a handler's identity: minified builds can make handlers new on every render
- Path alias `@/` maps to `src/`
- Branching: direct commits to `main` (solo project)

---

## Protected Files

Never modify without explicit human approval:

- `CLAUDE.md` (this file)
- `.gunawan/**`
- `.env*`
- `.claude/settings.json`
