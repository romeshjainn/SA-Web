# Concept C — "Pocket"

Status: prototype complete for G3 review (2026-12-04). Prototype: `prototypes/c/index.html` (open from `file://`). Screenshots: `prototypes/c/screenshots/`.
Fictional sample data only (`../shared/data.js`, holder "Asha Rao"). The architecture (IA, navigation, screens, interaction rules) is unchanged.

## 1. Design philosophy
A calm companion that feels native on the phone. **Grouping carries the hierarchy**, not cards or rules: soft neutral page, white rounded groups,
inset dividers, large titles, sheets. **One memorable element: the seal.** Every masked value sits in a small sunken mono well (`•••• 4821`, `₹ ••••`).
You can read the privacy state of a screen at a glance, and the privacy switch in the top bar uses the same tinted language. Everything else stays quiet.

| Principle | In practice |
|---|---|
| Thumb first | 56–60 px rows, 44 px targets, actions on a second line under the title, the tab bar and Add dock in the lower third |
| Seen, not decorated | No shadows on groups, no gradients, no card-in-card: a group is the only container |
| Copy is the hero | Every row carries labelled pill actions (text + icon). No overflow menus on rows |
| Hidden by default, obviously | Seals for masked values; revealed values get an accent tint and a "Hides in 24 s · Keep shown" line |

## 2. Visual identity
| Element | Choice |
|---|---|
| Surfaces | Mist page `#F2F3F0` / white groups (light). Near-black green-grey `#111312` / `#1B1E1C` (dark) |
| Accent | Spruce `#1D6A5E` (light) / `#7CC6B7` (dark). Used for primary pills, active tab indicator, privacy-on, focus ring, "copied" state |
| Category marks | 36 px circles (32 desktop), muted tint + Lucide icon, 9 tints (login, card, bank, document, note, contact, vehicle, date/bill, holding) |
| Brand mark | Spruce circle with `lock-keyhole` (desktop sidebar, unlock) |
| Icons | Lucide only, extracted from the app's installed `lucide-react` 1.82.0 (`tools/build-icons.mjs`), stroke 2 |

## 3. Typography
| Role | Family | Size / line / weight (phone; desktop) |
|---|---|---|
| Large title | Nunito Sans | 32/38 800, −0.02em; desktop header 22 800 |
| Section (h2) | Nunito Sans | 21/26 800; desktop 19 |
| Group header (h3) | Nunito Sans | 14/18 750, `--text-2`, sentence case (no all caps) |
| Detail title | Nunito Sans | 26/31 800 |
| Row title | Nunito Sans | 16/21 700; desktop 15/20 |
| Row subtitle, help | Nunito Sans | 14/19 400; desktop 13.5/18 |
| Pill label | Nunito Sans | 14 700 (13.5 in phone action strips) |
| Numbers, codes, masks | DM Mono | 13.5–16 400 tabular; money headline 22–30 |

One humanist, slightly rounded sans for everything; DM Mono **only** for numbers, card/account numbers, expiry and seals. Loaded via Google Fonts
(`next/font/google` in the app; no new package).

## 4. Colour system (verified with `prototypes/c/tools/contrast.mjs`, WCAG 2.x)
### Light
| Token | Hex | Key pair | Ratio |
|---|---|---|---|
| `--bg` | `#F2F3F0` | text on bg | 14.97 |
| `--group` | `#FFFFFF` | text on group | 16.68 |
| `--text` | `#1B1F1C` | text on fill (pills) | 14.15 |
| `--text-2` | `#565E59` | on group / on bg / on fill / on seal | 6.69 / 6.00 / 5.67 / 5.51 |
| `--text-3` | `#656C67` | on group / on bg | 5.39 / 4.84 |
| `--fill` | `#EBEDE9` | (pill and well surface) | — |
| `--seal` | `#E7EAE5` | text on seal | 13.74 |
| `--accent` | `#1D6A5E` | white on accent / accent on group / on bg | 6.41 / 6.41 / 5.76 |
| `--accent-text` on `--accent-tint` | `#185A50` on `#E0EEEA` | privacy-on, copied, Mark paid | 6.72 |
| `--danger` | `#B2352B` | on group / on danger tint | 6.11 / 5.03 |
| `--warn` | `#8A5200` | on warn tint / on group | 5.41 / 6.39 |
| `--line-strong` | `#878E89` | input border, switch off (non-text) | 3.35 |
| Category icons on their tint | e.g. login `#5B4B9F` on `#ECE9F6` | lowest: holding 5.11, date 5.16 | 5.11–6.02 |
### Dark
| Token | Hex | Key pair | Ratio |
|---|---|---|---|
| `--bg` / `--group` | `#111312` / `#1B1E1C` | text on group / on bg | 14.51 / 16.10 |
| `--text` | `#ECEFEC` | text on fill / seal | 12.39 / 11.60 |
| `--text-2` | `#A8B0AA` | on group / on fill / on seal | 7.57 / 6.47 / 6.05 |
| `--text-3` | `#959D97` | on group | 6.04 |
| `--accent` | `#7CC6B7` | on-accent `#0D2924` on accent / accent on group | 7.81 / 8.50 |
| `--accent-text` on tint | `#93D2C4` on `#1D3530` | | 7.64 |
| `--danger` | `#F0897F` | on group / on tint | 6.88 / 6.17 |
| `--warn` | `#E5B765` | on tint | 7.67 |
| `--line-strong` | `#6E7671` | non-text on group | 3.60 |
| Category icons on tint | | lowest: login 6.99 | 6.99–8.16 |

Not AA-relevant by design: group-vs-page (1.1–1.2) and dividers (1.34) are decorative; groups are identified by layout and headers, not their edge.
Tonal pill surfaces are ~1.1 against the group: the **label text** (≥ 5.5:1) identifies the control, as with a text button.

## 5. Spacing and density
| | Phone | Desktop |
|---|---|---|
| Page gutter / group padding | 16 / 16 | 28 (pane) / 16 |
| Row min height | 60 (single), + 44 per action strip line | 52 |
| Pill height (hit area) | 36 (44 via pseudo-element) | 32 |
| Group gap / section gap | 18 / 26 | 18 / 22 |
| Radii | group 16, pill full, field 12, seal 6, sheet 22 | same |
Scale is 4-based. Comfortable density per the brief: ~56–60 px phone rows, ~48–52 px desktop rows.

## 6. Component appearance
| Component | Look |
|---|---|
| Group | White rounded block, no border, no shadow; inset divider starts after the mark (64 px) |
| Row | Mark · title (700) · subtitle (with seal) · optional trailing status/pill; action strip on the next line(s) |
| Pill (tonal) | `--fill`, text + 16 px icon. Variants: primary (spruce), tint (Mark paid), ghost (Open site, Edit pins), danger-solid (T3 only), missing value (outlined, `aria-disabled`, "No CVV") |
| Copied state | Pill turns accent-tint with a check for 1.5 s; accessible name unchanged |
| Seal | Sunken mono well; dots in `--text-2`, last four in `--text` |
| Privacy switch | Pill with eye icon, text "Privacy on/off" and a 30 px track (`role="switch"`) |
| Tag | 22 px pill for status ("Expires in 25 days", "Primary", "Paid") |
| Toast | Inverted (dark on light theme, light on dark), 16 radius, icon, title + clipboard line, Undo/Close |
| Sheet | 22 px top radius, grabber, header with Close; groups inside use the page tone |

## 7. Navigation presentation
| | Phone | Desktop (1280) |
|---|---|---|
| Primary | Bottom tab bar: Home · Vault · Money · Search, icon in a 58×30 indicator pill (accent tint when active), bold label, `aria-current`; Home badge for overdue bills | 252 px sidebar on the page tone: brand, search field (Ctrl K), New, Home/Vault/Money as rounded items (current = white inset item), footer Settings · Lock vault · user |
| Top | Nav bar: sync · privacy switch · avatar; large title below, collapses into the nav bar on scroll | Content header: title (with crumb), page actions, privacy switch, "Up to date" sync text |
| Detail | Full-screen page with ‹ Back; tab bar stays | List pane (424 px) + detail pane; selected row = accent-tint |
| Capture | **Add dock**: an opaque band above the tab bar with a left-aligned "Add" pill, so it never covers row actions | "New" in the sidebar; "Add <type>" in the header |

## 8. Card and list design
No cards. Lists are grouped inset lists under sentence-case group headers. Row actions follow `interaction-rules.md` §3 exactly:
passwords (Username · Password, Open site on its own line on phone and inline on desktop), cards (Number · Expiry 08/30 ‖ CVV with a divider and ≥ 44 px gap),
bank accounts (Account no. · IFSC · All details), documents (Show number · Number), bills (trailing Mark paid), Money rows (amount seal + trailing Update).
Phone action strips span the row width under the mark so the card strip fits at 375 without wrapping CVV.

## 9. Form design
Grouped form: each field is a row in a group with a visible label above an outlined 46 px input (`--line-strong`, 3.35:1), "Required" on the right of the label.
Focus = 2 px spruce ring on the input. Inline errors in danger text with an icon, plus an error summary at the top with links. Password field: Show and
Generate pills inside the input, strength meter, the "Change it on the site first" hint. Personal-detail suggestion chip under Username. Phone: sticky
"Save login" footer; desktop: Cancel / Save login bottom-right.

## 10. Search experience
Large 52 px search field at the top (white, 16 radius). Phone empty query: Go to (rows with marks), Recently used (5), Commands, "RomOS doesn't keep a search history".
Results: wrapping type chips with counts (toggle buttons), grouped lists with full row anatomy and inline copy, Commands last. No results: message, hint, "Add “q” as a note",
Clear search. Desktop: Ctrl K opens a palette (680 px, 20 radius) with the same groups and a key legend footer; the results page (`/search?q=`) is list + detail.

## 11. Empty, loading and error states
| State | Pattern |
|---|---|
| Empty | One group: tinted circle mark, 19 px title, one-sentence direction, pill actions (e.g. "No documents yet" + Add document / Scan) |
| Nothing needs you | One-line group row with a check icon |
| Loading | Skeleton groups mirroring the real rows (circle + two lines + pill shapes), `aria-busy`, shimmer off under reduced motion |
| Error | Group with date-tint alert mark, plain cause, "Your encrypted data is unaffected", Try again + Go to Home |
| Unlock | Wrong password inline under the field; "Opening your vault…" skeleton |

## 12. Confirmation and destructive patterns
| Tier | Presentation |
|---|---|
| T1 | No dialog. Inverted toast with **Undo** and Close (Mark paid demo: row stays struck through, "Owed set to ₹0", 10 s) |
| T2 | Centred dialog naming the object, Cancel focused (pattern described; not one of the 12 screens) |
| T3 erase | A page: red-tint lead warning, numbered steps (1 counts list, kept items line; 2 Export backup; 3 password + "Type ERASE to confirm"), full-width danger pill "Erase 106 items", always enabled, validates on press with an error summary and inline errors. Danger zone lives last in Data & backup with red row titles |
Destructive styling appears only on the T3 button and Danger zone rows.

## 13. Privacy indicators
Shell switch (always visible, accent-tint when on) · seals for every masked value · one revealed value at a time in accent tint with "Hides in N s · Keep shown" ·
note previews "Note hidden" · utilisation shows "Used ••%" and an empty bar · Show buttons only where needed (S2–S4 while privacy is on; S1 always) ·
copy toast "Copied IFSC for HDFC Bank · Clear your clipboard when you're done." Privacy is a **per-device** preference (decisions-g2 #3); the prototype's
switch is local state and the copy describes it as this-device. UPI ID has its own Show and Copy in bank details (decisions-g2 #9).

## 14. Light mode
Mist page, white groups, spruce accent; the soft contrast between page and group gives the inset-list look without borders or shadows.

## 15. Dark mode
Green-tinged charcoal (not pure black), groups one step lighter, desaturated light tints for marks, mint accent with dark-on-accent text. Toasts invert
to light so they stand out. All text pairs ≥ 6:1.

## 16. Phone experience
Designed at 375 first: one column, large titles, 44 px targets, action strips on a second line, status bar and home indicator safe areas, tab bar 84 px
including the inset, Add dock above it, sheets for Mark paid, sticky footers for forms and Update all. No horizontal page scroll (audited by the screenshot script).

## 17. How it serves E1–E5
| Job | How Pocket serves it |
|---|---|
| E1 find anything | Big search field on its own tab / Ctrl K; results are rows you can copy from |
| E2 quick access | Home opens on Pinned + primary account + Recently used, each with copy pills |
| E3 browse and copy | Every row's strip copies without opening; seals show what is masked |
| E4 update balances | Update all page: one field per row, "No change", Saved · Undo, sticky net total + Done |
| E5 documents | Documents grouped by kind, Show number on the row (read aloud), detail with document face |

## 18. Risks and weaknesses (honest)
- **Tall rows.** Password rows on phone are ~140 px (title + copy strip + Open site line); a screen shows 3–4 items. Comfortable but slow to scan long lists. Direction B is much denser.
- **The card strip is at its width limit at 375** (13.5 px pill labels, tightened padding). At 320 px or 200 % text it wraps CVV to its own line; it stays non-adjacent but the divider can lead a line.
- **Money rows wrap long bank names** to two lines to keep the amount and Update visible; rows become uneven heights.
- **The Add dock costs 62 px** of phone height on Home.
- Tonal pills and groups rely on soft surface differences (≈1.1:1); in bright sunlight or on poor screens groups can look flat. Text contrast is fine.
- Native-feeling patterns (large titles, inset groups) read iOS-like; on Android they may feel borrowed. The tab indicator pill leans Material to balance it.
- Large-title collapse on scroll and the sheet are simulated; no swipe-to-dismiss.
- **Sample data gaps shown honestly:** no files on any document (preview uses a "document face" built from fields, Open full screen/Share shown unavailable), no `accessedAt`
  (Recently used order is a prototype choice), no primary flag (first account treated as primary per F-BANK), no recorded card statements (card bills show "No amount yet" and
  overdue for the 25 Nov due date: an approximation of the real derivation), no vehicle papers, no share links, no weak/reused passwords (Security group absent).
- Copy is simulated (toast + state); the clipboard is not written. Erase does nothing (toast says so). Unlock accepts any non-empty password.
- Not built: desktop T2 dialog, O-CAPTURE sheet, file viewer, context menus, palette keyboard grid model, 768 rail.

## 19. Implementation notes (Tailwind v4 + shadcn radix-nova)
- Tokens map to `@theme inline` in `app/globals.css`: `--background` = `--bg`, `--card` = `--group`, `--muted` = `--fill`, `--muted-foreground` = `--text-2`,
  `--primary` = `--accent`, `--accent` = `--accent-tint`, `--destructive` = `--danger`, `--border` = `--sep`, `--input` = `--line-strong`, `--ring` = `--accent`;
  add `--seal`, `--warn`, `--warn-tint` and nine `--tint-<type>` / `--tint-<type>-bg` pairs; `.dark` mirrors section 4.
- Fonts: `Nunito_Sans` and `DM_Mono` via `next/font/google` as `--font-sans` / `--font-mono`.
- Radius: set `--radius: 1rem` for groups; buttons use `rounded-full` through a `pill` size/variant in `button.tsx` cva (`default`, `tonal`, `tint`, `ghost`, `destructive`).
- Components: `Group`, `GroupHeader`, `Row` (slots: mark, title, subtitle, trailing, strip), `CategoryMark` (cva by type), `SensitiveValue` (seal / shown / revealed),
  `CopyButton`, `RevealButton`, `PrivacySwitch` (Radix Switch styled as a pill), shadcn `Sheet`/`Drawer` for Mark paid, `Sonner` for toasts (inverted theme),
  `Skeleton` for loading groups.
- Motion: 150 ms colour/transform on pills, 220 ms sheet and toast entry, everything collapses under `prefers-reduced-motion` (implemented in the prototype CSS).

## 20. Screenshot index (`prototypes/c/screenshots/`, JPEG q70, DPR 1, `#device` frame)
| Group | Files |
|---|---|
| 12 screens × phone/desktop × light/dark (48) | `NN-<screen>-<phone|desktop>-<light|dark>.jpg`: 01-unlock, 02-home, 03-search, 04-results, 05-password, 06-money, 07-bills, 08-documents, 09-document, 10-form, 11-privacy, 12-settings |
| State variants (phone + desktop light; first state also phone dark) | 01-unlock-loading/error · 02-home-empty/loading/error · 03-search-empty · 04-results-empty/loading/error · 05-password-loading · 06-money-update/empty · 07-bills-sheet/undo/empty · 08-documents-empty/loading/error · 10-form-error · 11-privacy-revealed · 12-settings-data/erase/error |
| Privacy off (phone + desktop light, phone dark) | 02-home, 04-results, 08-documents, 11-privacy, 07-bills: `NN-<screen>-privacy-off-<vp>-<theme>.jpg` |
Reproduce any shot from the URL hash, e.g. `index.html#screen=bills&vp=phone&theme=dark&privacy=on&state=sheet`. Re-shoot: `tools/screenshot.py [filter]` with the romos-playwright venv.
