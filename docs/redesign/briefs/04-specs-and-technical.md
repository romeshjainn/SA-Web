# Brief 04 — Direction-independent specifications (Phases 6–9, part 1)

Status: in progress (2026-12-04). These run in parallel with Phase 3 because they do not depend on the visual direction.
Read first: `README.md`, `decisions-g1.md`, `decisions-g2.md`, `ux/removals-review.md`, and the architecture docs in `ux/`.
**Do not repeat completed research.** Reuse discovery and G2 findings; verify only specific missing details in code. Cite `file:line` for every
code claim, and mark each statement as verified or assumed. Never invent store fields, actions, APIs or filenames.
One authoritative source per decision: reference existing docs by section instead of restating them.
No code edits, no git operations, no installs, no dev servers, never read `.env*`.

## T — Technical inventory (Technical Architect) · owns `technical/`
- `technical/architecture.md`: the actual source tree for implementers. Routes (`app/**`, route groups, dynamic segments, legacy URLs the
  architecture keeps), layouts and providers (theme, store, toaster, lock gate), feature component folders and what each contains,
  `components/ui/**` primitives present (shadcn), shared/common components worth reusing, hooks, styling conventions (`app/globals.css`
  tokens, `@theme inline`, dark mode mechanism, `cn`, cva usage), Capacitor/PWA touch points relevant to the UI (back button, safe areas,
  haptics, share sheet, file preview), and test infrastructure (vitest config, `tests/**` areas, any Playwright/e2e setup, scripts in package.json).
- `technical/store-contract.md`: the `useVault` contract as the UI must consume it. State shape and collections, each entity type with its
  real fields from `lib/types.ts`, every action with signature, return value and semantics (save, remove + undo incl. D-10 timing, link/unlink,
  markAccessed, setPreference, createShare, revokeShare, updateProfile, eraseAll, lock/session), preferences (incl. `maskByDefault`), loading/
  sync/offline flags, and the read-only `lib/` helpers the UI already uses (balances, money, format, dates, vehicles, banks, cards…).
  List clearly what the contract does **not** expose (e.g., pinning cards/accounts, confirm-balance-without-change).
- `technical/dependencies.md`: dependencies from `package.json` with exact versions, what each is used for today, and which the redesign
  will use (sonner, vaul, cmdk, motion, radix-ui, next-themes, lucide…). State the rule: no new dependencies without owner approval; list any
  the blueprint might want, with the reason, as owner questions.

## S1 — Global search specification (Search Specialist) · owns `screens/search.md`
Phase 6 of the owner's blueprint: entry points, keyboard shortcuts, mobile behaviour, results layout, categorisation, previews, matching and
filtering (exact algorithm today in `components/layout/vault-search.ts`, and what the redesign changes within the UI-composition rule and
ruling D-3), empty and no-result states and suggestions, keyboard navigation (APG combobox + grid per `ux/interaction-rules.md`), sensitive-
field handling (never index or show passwords, CVV; masking of numbers per privacy mode), result actions, copy actions, navigation to records.
**Required:** a field-by-field coverage table for every collection: field · stored today (`lib/types.ts` ref) · indexed today ·
indexable in the redesign without business-logic change · requires future business-logic change (and why) · shown in results? (privacy rule).
Do not promise coverage the data layer cannot support (e.g., text inside encrypted files, OCR). Where `ux/navigation.md` or
`ux/interaction-rules.md` already define search behaviour, reference them; if you find a contradiction, report it, don't edit those files.

## S2 — Privacy, security, navigation and responsive specs + G2 propagation (UX Architect) · owns `ux/` docs except `removals-review.md`
- **Propagate G2 decisions** (`decisions-g2.md`) into the UX docs so they agree: rationale §9 (mark decided), interaction-rules
  (per-device privacy, autofocus on lock screen, owed → ₹0, CVV/passwords always hidden, credit number follows privacy, joint holder
  optional edit, UPI ID in bank details with its own copy), navigation (Android back: sub-screens go back; double-press-to-exit only on Home),
  flows/screens where affected. Log each change in the rationale revision log.
- `ux/privacy-security.md` (Phase 7): the authoritative **user-facing behaviour spec** for privacy mode (per device: how it is stored as a
  device-local UI preference under ruling D-8, its default on a new device, how it relates to the synced `maskByDefault`, verified against code),
  masked financial values, credit card numbers, passwords, CVV, sensitive documents, note previews, reveal/hide, clipboard (honest wording per
  B5/SF-3), lock screen, unsaved work on lock (G2 #2: discard, honest wording, notice after unlock), destructive actions (R-DEST), vault
  erasure, account deletion. It specifies behaviour; R-PRIV/R-DEST stay the requirements. Where `interaction-rules.md` already holds a rule,
  keep one source (move or point, don't duplicate). End with a list of security issues needing backend/security remediation (reference
  `discovery/security-findings.md`, B19/F9).
- `ux/responsive-behavior.md` (Phase 8): minimum viewport (320 px) and behaviour at each breakpoint (320, 375, 768, 1024, 1280, 1536+) per
  region (navigation, top bar, lists, detail, sheets/dialogs, forms, tables, toasts), orientation, safe areas, short screens, text zoom 200%,
  and how phone layouts are designed (not shrunk). Update `ux/navigation.md` for: dashboard, search access, Money, Documents, Settings,
  back behaviour and navigation history (one authoritative place).
