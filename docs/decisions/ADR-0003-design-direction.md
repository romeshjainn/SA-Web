# ADR-0003: Design direction — Quiet Ledger

- Date: 2026-11-26
- Status: Accepted (Lead)
- Phase: 02
- Requirement IDs: S28, A04, A05, A06

## Decision
Direction **A — Quiet Ledger** (tokens: `src/design-system/tokens/tokens.css`, default with no `data-direction`). Fonts, all SIL OFL 1.1, self-hosted via `next/font/local` (licences in `src/design-system/fonts/files/`): **Fraunces** (display), **Instrument Sans** (UI), **JetBrains Mono** (secrets, card numbers). Light: paper `#f6f3ec`, ink `#1f1d1a`, accent `#2d5a4d`. Dark: `#131416` / `#ece7dd` / accent `#8fc2b0`.

## Reasons
Compared on the live `/design` page across light/dark at 390 and 1440 px (screenshots in `docs/design/exploration/`): A is the most distinctive and calm, best matches the "private notebook / ledger" personality, has the clearest 0/O and 1/l glyphs in its mono, the most premium money figures, and is the best neutral backdrop for the colourful payment cards.

## Alternatives
- B Instrument (Geist, graphite + orange): crisp but closest to a generic SaaS look.
- C Atelier (Bricolage, large radii, terracotta): warm but drifts toward soft/bubbly; card radii clash.

## Consequences
B and C token sets remain in `tokens.css` for the dev-only comparison; they can be removed later to reduce CSS. Known issue to fix: Discover card wordmark contrast (3.8:1) in `PaymentCard`.

## Amendment (2026-11-26): typography

The owner rejected the Fraunces / Instrument Sans / JetBrains Mono pairing. Direction A now uses **Geist** for display and UI text and **Geist Mono** for secrets and numbers (`src/design-system/tokens/tokens.css`). h1 and h2 default to weight 600 with -0.02em tracking. The palette, radii and layout are unchanged.
