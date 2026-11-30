@AGENTS.md

# Vault — Project Guide

## What we're building
**Vault** is a personal digital vault and organizer. One place to store and quickly access personal documents, identity cards, vehicle documents, bank accounts, debit/credit cards, passwords, emails, mobile numbers and other important info. Single user, personal use. Core value: **find anything in seconds, feel safe doing it.**

## Current goal (read this first)
- **UI/design only, with mock data.** No backend, auth, encryption, DB, API routes or server actions.
- **Speed and visual quality over completeness.** Ship polished screens fast; we'll refine later.
- **No overengineering.** No state libraries, no data-fetching layers, no generic abstractions "for later". Local `useState` + typed mock data is enough.

## Tech stack (verified from package.json — check it before assuming versions)
- **Next.js 16** App Router (Turbopack, React Compiler-ready). APIs differ from older Next — read `node_modules/next/dist/docs/` before using an unfamiliar API.
- **React 19.3**, **TypeScript 6**
- **Tailwind CSS v4** — CSS-first config in `app/globals.css` (`@theme inline`). There is **no** `tailwind.config.*`.
- **shadcn/ui** (`radix-nova` style, `radix-ui` primitives, CSS variables, neutral base). Add components with `npx shadcn@latest add <name>`.
- **lucide-react** icons · **motion** (animation) · **next-themes** (light/dark) · **cva** + `cn` from `@/lib/utils`

## Project structure
```
app/                     routes (App Router). (app)/ group for the main shell
components/ui/           shadcn primitives — generated, edit sparingly
components/<feature>/    feature components (vault-items/, cards/, documents/, ...)
components/layout/       app shell: sidebar, topbar, mobile nav
lib/mock/                typed mock data, one file per domain
lib/types.ts             shared domain types
lib/utils.ts             cn() and tiny helpers
```

## Coding conventions
- Server Components by default; add `"use client"` only on the leaf that needs state/events/motion.
- Pages/layouts: use the global `PageProps<'/route'>` / `LayoutProps<'/route'>` helpers; `params`/`searchParams` are **async** (await them).
- Named exports for components; one component per file; kebab-case filenames (`vault-item-card.tsx`).
- Props typed with `type`, no `any`. Import domain types from `@/lib/types`.
- Style only with Tailwind utilities + theme tokens (`bg-card`, `text-muted-foreground`). No hex/arbitrary colors in components, no inline styles, no CSS modules.
- Variants via `cva`, class merging via `cn()`.
- Do only what's asked. No tests, comments, logging or validation unless requested.

## Design principles (Vault visual language)
Premium, modern, minimal, sophisticated — a polished fintech/productivity product.
- **Calm and trustworthy.** Cool neutral surfaces, one restrained accent, generous whitespace. No flashy gradients, glows, glassmorphism or decorative blobs.
- **Typography carries hierarchy.** Geist Sans for UI, Geist Mono (`tabular-nums`) for numbers, card/account numbers and codes. Clear scale; weight and color for hierarchy before size.
- **Elegant cards.** Subtle 1px borders, soft or no shadow, consistent radius, consistent internal padding.
- **Sensitive data is masked by default** (`•••• 4821`), with explicit reveal and copy actions plus toast feedback.
- **Category identity is subtle**: each item type (identity, vehicle, bank, card, password, contact) gets a muted tint + lucide icon, never loud color.
- **Motion is functional only**: 150–250ms for hover/press/enter/exit; respect `prefers-reduced-motion`.
- **Both light and dark mode** must look intentional.
- Every list/view has designed **empty, loading (skeleton) and no-results states**.

## Responsive requirements
- **Mobile-first.** Design at 375px first, then enhance at `md` (768) and `lg` (1024+).
- Navigation: bottom tab bar or sheet on mobile → collapsible sidebar on desktop.
- Touch targets ≥ 44px, no horizontal page scroll, readable without zoom.
- Modals become bottom drawers/sheets on mobile.

## Component guidelines
- Use shadcn primitives first; compose them into feature components. Don't fork primitives without reason.
- Prefer composition (children, slots, compound components) over boolean-prop sprawl.
- Keep components small and presentational; pass mock data in via props from the page.
- Accessibility baseline: semantic HTML, labelled icon buttons, visible focus rings, AA contrast.

## Skills — MANDATORY workflow
Skills are not decoration. **Before writing or changing any UI, load the relevant skills with the Skill tool, and re-check them while you build.** If you skip one that applies, you're doing it wrong.

| When you're… | Load |
|---|---|
| Starting any new screen, page or visual change | `frontend-design` (always first — holds Vault's tokens & visual language) |
| Writing Next.js pages, layouts, routes, mock data | `nextjs-frontend` |
| Styling, theming, tokens, adding shadcn components | `tailwind-shadcn` |
| Any layout work (that's all of it) | `responsive-mobile-first` |
| Creating/structuring components | `component-architecture` (+ global `vercel-composition-patterns` for complex APIs) |
| Dashboards, overviews, lists, tables, stats | `dashboard-ui` (+ global `dataviz` for any chart) |
| Forms, dialogs, sheets, drawers, menus, toasts | `forms-modals-interaction` |
| Palette/font/style research or inspiration | global `ui-ux-pro-max` |
| Reviewing finished UI / a11y pass | global `web-design-guidelines` |
| Checking it in a real browser / screenshots | global `webapp-testing` |
| React perf concerns | global `vercel-react-best-practices` |

Protocol for each UI task:
1. Identify which rows above apply → load those skills **before** coding.
2. Follow their checklists while implementing.
3. Before finishing, run the skill checklists against the result (responsive at 375/768/1280, dark mode, empty/loading states, a11y).
4. If a new recurring pattern emerges, update the matching skill instead of creating a new one.
