# Direction A — "Ledger"

Phase 3 · Visual direction · Gate G3 · Visual Designer A · 2026-12-04
Prototype: `prototypes/a/index.html` (opens from `file://`; loads `../shared/data.js`, fictional data for "Asha Rao", today 4 Dec 2026).
Screenshots: `prototypes/a/screenshots/` (captured with `prototypes/a/tools/screenshot.py` in the isolated Playwright venv).

The architecture is unchanged: four destinations (Home · Vault · Money · Search), inline row copy with CVV set apart, Needs you and Quick access
on Home, Money with Update all and Bills & dues, one detail template, privacy mode with single-value reveal, Undo toasts, erase as a page,
no swipe-only actions and nothing covering copy buttons. This document covers only how it looks and how its parts are presented.

---

## 1. Design philosophy

RomOS holds the paperwork of a life: account numbers, policy numbers, balances, due dates. The oldest good interface for that kind of
material is the **account book**: a page of ruled lines, a label column, a figure column, and a total with a double rule under it.
Ledger takes that discipline literally.

- **Structure comes from rules and alignment, not containers.** There are no cards and no tinted panels. A heavy 1 px ink rule opens
  a section. Hairline rules separate entries. Labels, values and actions sit in columns that line up from row to row.
- **Typography does the hierarchy.** A serif sets page and entry titles and the large money figure. Serif small caps name sections
  ("Quick access", "Bills & dues"). A sans carries the UI. A monospace carries anything you might read aloud or compare digit by digit.
- **Actions are words.** Row actions are quiet underlined text buttons ("Username", "Password", "Show number", "Mark paid"). There is one
  solid button per page at most, and it is the page's primary action (Unlock, Update all, Save login, Save payment, Erase).
- **One bold gesture.** The money total is set in serif with an accounting **double rule** under it. Everything else is kept quiet so
  that this, and the data itself, are what you notice.

What Ledger refuses: cards, tiles, KPI walls, tinted category circles, badges for everything, icon-only row buttons, gradients, glows,
shadows on content. The only shadows in the product sit under things that genuinely float (toast, popover, palette).

## 2. Visual identity

| Element | Treatment |
|---|---|
| Surface | Warm paper (light) / warm charcoal (dark). A single flat surface; `paper-2` is used only for the selected row, skeletons and the file-preview well |
| Ink | Near-black warm ink for text; one **ink-blue** accent (the colour of a fountain-pen entry) for every interactive word |
| Rules | 1 px ink rule under a section heading; 1 px warm hairline between entries; 3 px double rule under the money total only |
| Marks | Lucide icons at 18 px, stroke 1.5, in tertiary ink, with no container. Type identity is the icon shape, never a colour |
| Red | Reserved for "overdue", errors and destructive actions (and the overdue badge on the Home tab). Never decorative |
| Radius | 2 px on buttons and inputs, 10 px only on the phone sheet's top edge. Paper doesn't have rounded corners |
| Wordmark | "RomOS" in the serif, weight 500. On the lock screen it sits on a ruled masthead with the date, like the head of a ledger page |

The accent is deliberately **not** a warm clay or terracotta: ink-blue on warm paper reads as "written entry", and keeps the warm neutrals
from tipping into a beige lifestyle brand.

## 3. Typography

| Role | Family | Size (phone / desktop) | Weight | Notes |
|---|---|---|---|---|
| Page title (top bar, phone) | Newsreader | 22 px | 450 | Optical sizing on |
| Page title (desktop header) | Newsreader | 30 px | 450 | |
| Entry title (detail h2) | Newsreader | 26 / 30 px | 450 | `letter-spacing: -0.01em` |
| Money total | Newsreader | 42 px | 400 | Lining tabular figures, `₹` set in the sans at 55 % and raised: a ledger convention, the currency is smaller than the figure |
| Section heading | Newsreader small caps | 16 / 15.5 px | 500 | `font-variant-caps: all-small-caps`, +0.045em. Replaces the tracked all-caps sans label |
| Field label (detail) | Newsreader small caps | 15 px | 500 | Secondary ink |
| UI text, row titles | Geist | 15 / 14 px | 400 / 500 | Row title 500 |
| Secondary line, meta | Geist | 13 px | 400 | Secondary ink |
| Text buttons | Geist | 14 / 13.5 px | 500 | Accent, underline offset 4 px |
| Numbers, codes, masks | Geist Mono | 0.93–0.95 em | 400 | Tabular; masks use the same face so `•••• 4821` and `5555 5555 5555 4444` occupy the same column |

Scale: 13 · 15 · 16 · 22 · 26 · 30 · 42 (roughly a 1.2 ratio from 15). Weight and colour carry hierarchy before size; nothing in the UI
is larger than 30 px except the one total. All numerals are lining and tabular everywhere (`font-variant-numeric` on the root).
Families: Newsreader via Google Fonts (`next/font/google` in the app), Geist and Geist Mono (already the app's fonts).

**Small caps note:** Google's Newsreader build has no true small-caps glyphs, so the browser synthesises them. At 15–16 px they read
well in the screenshots, but they are lighter than real small caps. See Risks.

## 4. Colour system

### Light — "Paper"
| Token | Hex | Use | Contrast on `paper` | on `paper-2` |
|---|---|---|---|---|
| `paper` | `#F6F4EF` | Background | — | — |
| `paper-2` | `#ECE8E0` | Selected row, skeleton, preview well | — | — |
| `ink` | `#1F1D1A` | Text, section rules, solid button | **15.30** | 13.76 |
| `ink-2` | `#57524A` | Secondary text, labels | **7.05** | 6.34 |
| `ink-3` | `#6E685F` | Tertiary text, icons, "copy" lead-in | **5.02** | 4.51 |
| `accent` | `#284A8C` | Text buttons, focus ring, links | **7.80** | 7.02 |
| `accent-soft` | `#E3E8F3` | Background of a revealed value | ink on it **13.69**, accent on it 6.99 | |
| `red` | `#A02E25` | Overdue, errors, destructive | **6.56** | 5.90 |
| `green` | `#2F6B3A` | Saved, strength bar | **5.82** | 5.23 |
| `rule-strong` | `#8A8378` | Input underline, CVV divider (UI boundary) | **3.41** (≥ 3:1) | 3.07 |
| `rule` | `#DCD6CB` | Hairlines between entries (decorative) | 1.32 (non-essential) | |
| Toast | `#1F1D1A` bg, `#F6F4EF` text, `#B9CBF2` action | | text **15.30**, action **10.32** | |
| Destructive button | `#A02E25` bg, `#F6F4EF` text | | **6.56** | |

### Dark — "Charcoal"
| Token | Hex | Use | Contrast on `paper` | on `paper-2` |
|---|---|---|---|---|
| `paper` | `#1B1A18` | Background | — | — |
| `paper-2` | `#26241F` | Selected row, skeleton, well | — | — |
| `ink` | `#ECE7DE` | Text, rules | **14.12** | 12.59 |
| `ink-2` | `#B5AEA2` | Secondary | **7.90** | 7.04 |
| `ink-3` | `#9A9286` | Tertiary, icons | **5.66** | 5.04 |
| `accent` | `#A8BEEC` | Text buttons, focus | **9.31** | 8.30 |
| `accent-soft` | `#28303F` | Revealed value background | ink on it **10.76**, accent 7.09 | |
| `red` | `#EE9086` | Overdue, errors, destructive | **7.43** | 6.62 |
| `green` | `#8FC79A` | Saved | **8.95** | 7.98 |
| `rule-strong` | `#7C756A` | Input underline, dividers | **3.82** | 3.40 |
| `rule` | `#3A3731` | Hairlines (decorative) | 1.47 (non-essential) | |
| Toast | `#ECE7DE` bg, `#1B1A18` text, `#284A8C` action | | text **14.12**, action **6.96** | |
| Destructive button | `#EE9086` bg, `#1B1A18` text | | **7.43** | |

Ratios were computed with the WCAG 2.x relative-luminance formula (script in the designer's scratchpad, values above are its output).
Every text pair is ≥ 4.5:1 (the tightest is `ink-3` on `paper-2` in light, 4.51, used only for the row mark icons and the "copy"
lead-in on a selected row). Interactive boundaries (`rule-strong`, focus ring) are ≥ 3:1. Hairline `rule` is decorative: every row is
also separated by spacing and alignment, so nothing depends on seeing it.

## 5. Spacing and density

- Base unit 4 px. Page margin 16 px (phone), 28 px (desktop). Section gap 26 px. Hairline rows: 10 px top padding, actions sit on the
  row's second line inside their own 44 px target.
- **Phone:** single-line rows (expiring items, settings index, disclosure rows) are 48 px. Two-line rows with an action strip are about
  88 px: name, secondary line, then the strip. That is taller than the brief's ~48 px ideal; it is the cost of 44 px word buttons on a
  second line, which the architecture requires (no button under 44 px, no ⋯ on rows).
- **Desktop:** rows are 52 px and the actions move into an **aligned right-hand column**, so the copy words line up vertically down the
  list like a ledger's figure column. Detail fields are 46 px: label column 150 px, value column, actions right.
- Money rows are a three-column ledger on desktop (name/meta · figure · actions) and a 2×2 grid on phone (name · figure / meta · actions).

## 6. Component appearance

| Component | Ledger treatment |
|---|---|
| Text button | Accent word, 1 px underline at 35 % accent, full accent on hover; pressed `scale(.97)`; **toggle pressed** = 2 px solid underline (`aria-pressed`). After copy: a check glyph for 1.5 s, accessible name unchanged |
| "copy" lead-in | Phone action strips start with a small-caps "copy" in tertiary ink, so the words that follow read as "copy: Username, Password". It is `aria-hidden`; each button's name is "Copy password for Gmail" |
| CVV separation | A vertical `rule-strong` divider and a full gap before CVV: `Number · Expiry 08/30 │ CVV` |
| Missing value | The slot keeps its place, tertiary ink, no underline, `aria-disabled` with the reason ("No CVV") |
| Primary button | Solid ink rectangle, paper text, 2 px radius. One per page |
| Secondary button | Outline ink (Update balances, Share…, Add document in an empty pane) |
| Destructive button | Solid red, used only for the final T3 action |
| Privacy switch | Text first: "Privacy on" + a small ink track. On desktop an eye-off/eye glyph precedes it |
| Masked value | Mono, secondary ink: `•••• 4821`, `₹ ••••`, `••••••••` |
| Revealed value | Primary ink on `accent-soft` with a 3 px soft halo; a countdown line under it ("Hides in 24 s · Keep shown · Hide now") |
| Disclosure row | Title left, a one-line summary right, chevron; never hides the primary copy fields |
| Selected row (desktop) | `paper-2` band bleeding to the pane edges, no left bar, no border |
| Chips | A typeset index, not pills: words with mono counts; the current one is ink with a 2 px underline |

## 7. Navigation presentation

**Phone.** Top bar: serif title (or "‹ Back" in accent on detail pages), the top-bar **Add** word in Vault views, the privacy switch,
sync glyph and the avatar initials in a hairline circle. Bottom tab bar: four Lucide icons with labels, the current tab in ink with a
2 px ink rule on the tab bar's top edge above it; others secondary ink. The overdue-money badge is the only filled red element.
Home's capture "Add" is a **ruled strip directly above the tab bar**, left-aligned ("+ Add · Note, login, card, document…"), so it is in
the thumb zone and never floats over any row (an earlier floating version covered row titles and was replaced).

**Desktop.** A 224 px sidebar ruled off by a hairline: serif wordmark, a search field drawn as an underlined line with `Ctrl K`, "New" in
accent, then Home · Vault · Money as plain words with a 2 px ink rule at the left edge for the current one ("2 overdue" in red mono next
to Home). Footer: Settings, Lock vault, account. Content header: serif page title, the page's Add word, then the privacy switch and the
sync text on the right. Vault views are list + detail with a hairline between panes.

## 8. Card and list design (there are no cards)

Lists are ledgers. A section opens with serif small caps on a 1 px ink rule, with the section's summary or count right-aligned in the
same line ("Expiring or missing info · 25 documents · Select"). Rows are separated by hairlines. The row anatomy follows
`interaction-rules.md` §3 exactly; only the presentation changes:

- Leading mark: bare 18 px Lucide icon, tertiary ink.
- Title (500) / secondary line (13 px, secondary ink), where identifiers sit in mono after a 10 px gap rather than a middle dot, so the
  dots of a mask never merge with a separator.
- Status right-aligned in the title line (phone) or under the title (desktop): "Expires in 25 days", red "Overdue by 9 days".
- Actions: second line (phone), aligned right column (desktop).
- The whole row opens the item (a stretched link); the action words sit above it.

The credit-card face from the old app is not drawn as a card: the detail shows the number, expiry, name and CVV as ruled fields. The
document "face" exists only as the file preview, and one reveal covers both the preview and the Number field.

## 9. Form design

Fields are **underlined lines**, like a form printed on paper: a 13 px label above, a 44 px input with a 1 px `rule-strong` underline,
hint text below. Focus thickens the underline to 2 px accent **and** draws the standard 2 px accent focus ring around the field, so focus
never relies on a thickness change alone. Errors turn the underline red, add an icon and a sentence under the field, and a summary line
above the form ("2 things to fix before saving"); focus moves to the first invalid field. In-field actions (Show, Paste, Generate,
Saved) are text buttons on the field line. The phone form is a full page without the tab bar and with a sticky "Save login" bar; the
desktop form fills the detail pane next to the Passwords list. A masked prefilled value (Mark paid's amount) uses text-security dots
until "Show", never revealing on focus.

## 10. Search experience

A **full-width plain field**: no box, a 2 px ink underline, the query set in the serif at 22 px so what you typed reads like a heading.
Results appear under serif small-caps group headers with a right-aligned count (Passwords 1, Cards 2, Bank accounts 1, Bills · Money 1),
every row carrying the same inline copy words as everywhere else, and Commands always last. Type filters are the chip index above
the groups. The empty query shows Go to (a run of accent words), Recently used (three rows with copy) and Commands, plus the line
"RomOS keeps no search history". On desktop, `Ctrl K` opens the same composition as a paper sheet over a dimmed app (the only content
surface with a shadow), with a keyboard legend in the footer; "See all results" is the two-pane page shown in screen 04.

## 11. Empty, loading and error states

- **Empty:** one serif sentence at 19 px saying what the place is for, then the add words under it ("No documents yet. Photograph an ID,
  policy or certificate to keep it with its number." · Add document). Home's empty vault offers "add: Login · Card · Document · Note" and
  "Add sample data". No illustrations.
- **Loading:** skeletons with the real row anatomy (mark, two lines, figure) on hairline rows in `paper-2`; a gentle opacity pulse that
  is removed under reduced motion; `aria-busy` and one polite status line.
- **Error:** inline, in place of the failed part only: red circle-alert icon, one plain sentence ("Bills and renewals couldn't load.
  Everything else on Home still works."), and a "Try again" text button. The rest of the screen stays usable.
- **No results:** serif sentence "Nothing matches “hdfx”.", a hint, then "Add “hdfx” as a note" · "Clear search".

## 12. Confirmation and destructive patterns

- **T1 (reversible):** no dialog. The row stays in place struck through in tertiary ink ("Paid" in green), and a persistent ink toast
  says exactly what happened with **Undo** and **Close** ("HDFC credit card bill marked paid. Owed set to ₹0"). Undo works in the prototype.
- **Mark paid without a statement (O-MARK-PAID):** a bottom sheet on phone, a popover anchored under the row's Mark paid on desktop:
  "Record payment", amount (prefilled, masked under privacy), paid on, "Also set amount owed to ₹0" ticked, **Save payment** / Cancel.
- **T2:** a centred dialog naming the object and the consequence, Cancel focused (pattern defined, not one of the 12 screens).
- **T3 (erase vault):** a page, never a dialog. Settings › Data & backup ends in a **Danger zone** opened by a red rule and red small caps;
  the two actions there are red text buttons with an ellipsis. The erase page is a numbered sequence (the content really is a sequence,
  so serif numerals 1–4 are used): what will be erased, counted from the data (106 items; files 0; no active share links; what is kept),
  Back it up first, Master password, "Type ERASE to confirm". The final **solid red** "Erase 106 items" is always enabled and validates on
  press: inline errors at fields 3 and 4, focus to the first, nothing erased. The end state says what happened and offers Go to Home.
  This is the only solid red in the product.

## 13. Privacy indicators

- The top bar (phone) and content header (desktop) always show the switch with its state in words: **"Privacy on" / "Privacy off"**.
  It is per device (decisions-g2 #3, ruling D-8) and defaults to on; the prototype keeps it as local UI state.
- Under privacy on, every S2 shows `•••• last4` in mono, every S3 `₹ ••••`, S4 `••••`, note bodies "Note hidden". S1 (password, CVV) is
  `••••••••` in every mode.
- A **revealed** value is the only thing on the page with a tinted background (`accent-soft`), so it is obvious what is exposed. Under it
  a countdown line: "Hides in 30 s · Keep shown · Hide now". One reveal at a time; a new reveal re-masks the previous one; toggling privacy,
  navigating or the timer clears it. The Show button's pressed state is a 2 px underline.
- Copy never reveals: the toast says "Copied IFSC for HDFC Bank — Clear your clipboard when you're done" (honest wording; the prototype
  never promises automatic clearing).
- Bank details include the **UPI ID with its own Show and Copy** (decisions-g2 #9), and "Copy all details" includes it.

## 14. Light mode

Warm paper `#F6F4EF` with warm-black ink and ink-blue actions. The double-ruled total, ink section rules and hairlines give it the look of
a well-kept account book. Red is a muted brick (`#A02E25`) so overdue lines are clear without alarm. Screens 02, 05, 06, 08 light are the
reference set.

## 15. Dark mode

Not an inversion: a warm charcoal `#1B1A18` (not the default tinted near-black), ink `#ECE7DE`, a lighter periwinkle ink accent
`#A8BEEC`, salmon red `#EE9086` and sage green. Rules keep their roles: the section rule is the light ink, the hairline a warm
`#3A3731`. The toast inverts to light paper with the dark ink-blue action, so it still reads as a separate slip. Selected rows use a
slightly lifted charcoal. All ratios are in §4; the dark screenshots were inspected for every screen.

## 16. Phone experience

Designed at 375 × 812 first: status bar and home-indicator safe areas, a 52 px top bar, the 72 px tab bar with its own 18 px bottom inset,
toasts directly above the tab bar with matching bottom padding in the list, sheets that rise from the bottom over the tab bar. Every
row action is a word in a 44 px target with ≥ 8 px between targets (the automated check in `tools/screenshot.py` flags anything under
44 px; the only remaining flags are checkboxes whose 44 px label is the target). No horizontal page scroll at 375 (checked on every
phone screenshot); only the chip index scrolls horizontally, and it scrolls the current type into view.

## 17. How Ledger serves E1–E5

| Job | How the language helps |
|---|---|
| **E1 find anything** | The search field is the largest type on the page; results are grouped under unmistakable small-caps headers with counts; copy words are on every result |
| **E2 shortest path to what I use** | Home's Quick access is a ruled list where each row already carries its copy words; on desktop they align into one column you can scan top to bottom |
| **E3 copy without opening** | Word buttons ("Account no.", "IFSC", "All details") are self-describing; CVV is physically set apart by a divider and gap; the "copy" lead-in names the verb once per row |
| **E4 update balances** | Money reads as a ledger (figure column, double-ruled total); Update all is the page's one solid button; the update page is a column of ruled entries with "No change" and "Saved · Undo" |
| **E5 share or show a document** | The detail puts the number (Show, Copy), the preview and **Share…** (outline button) in the first screen; one reveal covers the preview and the field |

## 18. Risks and weaknesses (honest)

1. **Phone rows are tall.** Two-line rows with a 44 px word strip are ~88 px, so a 375 × 812 screen shows about five passwords. Ledger
   spends height to keep words instead of icons. Direction B will fit more. Mitigation if chosen: put single-action types (documents'
   two actions, contacts) on one line, keep the strip only where three or more actions exist.
2. **Text buttons are quieter than buttons.** Underlined accent words are clear to sighted users who know the convention, but they look
   less "tappable" than pills. The underline is always present (never hover-only); usability testing should confirm first-time users find them.
3. **Synthetic small caps.** Newsreader on Google Fonts lacks real small caps, so browsers fake them. Acceptable at 15–16 px, weaker on
   low-DPI Windows screens. Alternatives if chosen: a serif with true `smcp` (e.g. self-hosted Source Serif 4) — which would need an owner
   decision on fonts — or sentence-case serif headings at the same size.
4. **The hairline is decorative only** (1.32:1 light, 1.47:1 dark). Structure must never depend on it; I kept spacing and alignment doing
   the work, but implementers must not use `rule` for anything interactive.
5. **The brief's calibration list names "warm paper + serif + hairline broadsheet" as a common generated look.** The brief asks for exactly
   that language, so I followed it; distinctiveness comes from the account-book specifics (figure columns, double-ruled total, copy lead-in,
   ink-blue entries, underlined form fields), not from novelty. A reviewer may still find it close to an editorial template.
6. **Serif money figure:** Newsreader has no `₹` glyph, so the symbol is set in the sans at a smaller size. I like the result, but it is a
   deliberate mixed-font figure and must be built carefully (one component).
7. **Desktop list panes are narrow for long names.** With the action column on the right, titles get about 150–200 px in a 540 px pane and
   truncate ("EPFO (UAN) · unifiedportal-mem.epfindia.gov…"). The full title is in the detail; a tooltip/title attribute is advisable.
8. **Desktop Money needs scrolling to reach balances** because the fixed order puts Bills & dues first. Screen 06 desktop shows the top;
   `06-money-balances-desktop-*` shows the balances. This is the IA's order, not a Ledger choice.
9. **Prototype simplifications:** the sample data has no files, so the document preview uses an abstract page labelled "Illustrative file"
   (an annotation in grey system type, not part of the design). Home's "Recently used" order, the primary bank (first account; the sample
   has no `primary` flag) and "Member since Dec 2026" are presentational assumptions. Card bills are derived as `lib/card-bills.ts` would
   for this data (HDFC and ICICI: expected cycle 5 Nov, due 25 Nov, outstanding > 0, no statement → "Overdue by 9 days", no amount yet).
   Clipboard writes may be refused under `file://`; the toast is still shown and a console warning is logged. Several secondary actions
   (Edit, Share, Filters, Export) show a toast instead of their real flow.
10. **The phone top bar is full.** Title + Add + "Privacy on" switch + sync + avatar only just fit at 375 px; the Add, privacy and
    sync targets are each ≥ 44 px tall but sit close together horizontally (visual gap ≈ 8 px), and at 320 px the sync glyph must move into
    the avatar menu as `navigation.md` already allows. Long type names would truncate the title.
11. **Not checked:** real-device rendering, screen-reader output (names and live regions are in the markup but were not tested with
    NVDA/VoiceOver/TalkBack), 200 % text, 320 px width, tablet rail (768), and forced-colors mode.

## 19. Implementation notes (Tailwind v4 + shadcn radix-nova)

- **Tokens** in `app/globals.css` `@theme inline`, mapped onto shadcn's variables so primitives inherit them:
  `--background: #F6F4EF; --foreground: #1F1D1A; --muted: #ECE8E0; --muted-foreground: #57524A; --primary: #1F1D1A;
  --primary-foreground: #F6F4EF; --accent-foreground/--ring: #284A8C; --destructive: #A02E25; --border: #DCD6CB; --input: #8A8378;
  --radius: 0.125rem` (+ `.dark` values from §4). Add custom tokens `--ink-3`, `--rule-strong`, `--accent-soft`, `--success`.
- **Fonts:** `next/font/google` `Newsreader` (variable, opsz) as `--font-serif`; Geist / Geist Mono are already present. Utilities:
  `font-serif`, `font-mono`, `tabular-nums lining-nums` on `html`. A `.sc` utility: `font-serif [font-variant-caps:all-small-caps] tracking-[.045em]`.
- **Components (compose shadcn, don't fork):** `Button` gets a `variant: "text"` (underlined accent word, `min-h-11`, `::after` hit area) and
  keeps `default` (solid ink), `outline`, `destructive`. `Switch` for privacy with visible label text. `Sheet` (side="bottom") for phone
  sheets and `Popover` for desktop Mark paid; `Dialog` for T2 and the palette (`Command` inside); `Sonner` toasts restyled to the ink slip.
  `Input` restyled to the underline field via a `variant: "line"`. `Skeleton` with `bg-muted` and `motion-safe:animate-pulse`.
- **Ledger primitives (new, presentational):** `LedgerSection` (small-caps heading on `border-b border-foreground`, aside slot),
  `LedgerRow` (grid: mark · body · status · actions; desktop moves actions to `col-3 row-span-2`), `FieldRow` (label · value · actions),
  `MoneyFigure` (serif figure, sans `₹`, `border-b-[3px] border-double`), `SensitiveValue` / `RevealCountdown` per R-PRIV.
- **Motion:** 150–250 ms, `cubic-bezier(.23,1,.32,1)` for enter/press, `cubic-bezier(.32,.72,0,1)` for the sheet; toast rises 8 px; no
  stagger; `motion-reduce:` removes transforms and the skeleton pulse. Programmatic scroll jumps.
- **Focus:** one ring everywhere: `focus-visible:outline-2 outline-offset-2 outline-ring`; fields ring the whole field line.

## 20. Screenshot index

All files are in `prototypes/a/screenshots/`, JPEG q70, DPR 1, privacy **on** unless the name says otherwise. Each URL hash reproduces a
shot, e.g. `index.html#screen=bills&vp=phone&theme=dark&privacy=on&state=sheet`.

**Base set (12 screens × phone/desktop × light/dark = 48):** `NN-<screen>-<phone|desktop>-<light|dark>.jpg` for
01 unlock · 02 home · 03 search · 04 results · 05 password · 06 money · 07 bills · 08 documents · 09 preview · 10 form · 11 privacy · 12 settings.

**Variants:** `NN-<screen>-<variant>-<vp>-<theme>.jpg`

| Screen | Variants |
|---|---|
| 01 unlock | error (phone, desktop), loading (phone) |
| 02 home | empty (phone, desktop; light, dark), loading, error (phone, desktop), revealed (net total shown; phone, desktop; light, dark), privacy-off (phone, desktop), focus (focus ring on a copy word; phone light, dark) |
| 04 results | empty (no results; phone, desktop; light, dark), loading, error (phone, desktop), revealed (query "pan": PAN number shown with countdown + copy toast; phone, desktop; light, dark), privacy-off (phone) |
| 06 money | balances (scrolled to bank accounts; phone, desktop; light, dark), update-all (phone, desktop; light, dark), privacy-off (phone, desktop), loading, error (phone) |
| 07 bills | mark-paid-sheet (phone sheet, desktop popover; light, dark), paid-undo (struck row + Undo toast; phone, desktop), empty (phone) |
| 08 documents | empty (phone, desktop; light, dark), loading, error (phone, desktop), revealed (phone, desktop; light, dark), privacy-off (phone) |
| 09 preview | revealed (one reveal covers preview and field; phone, desktop) |
| 10 form | error (inline errors, first field focused; phone, desktop; light, dark) |
| 11 privacy | revealed (account number shown with countdown + clipboard toast; phone, desktop; light, dark), privacy-off (phone, desktop; light, dark) |
| 12 settings | erase (phone, desktop; light, dark), erase-error (phone, desktop), erased (phone) |

Working interactions in the prototype (local state): copy (toast + check), reveal / Keep shown / Hide now with a 30 s re-mask timer,
privacy switch (live-region announcement), Mark paid (sheet or popover → struck row → Undo), inline Update on Money rows, Update all
(Enter saves and moves on, Enter on empty = No change, Undo per row, Done summary), the search field (typing goes to results), the login
form's validation, and the erase page's validation (password + ERASE, case-insensitive).
