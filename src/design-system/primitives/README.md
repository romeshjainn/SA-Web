# Design-system primitives

**Purpose:** the custom UI building blocks for Personal Vault (Phase 02, Stream A). They're built on native elements (`<button>`, `<input>`, `<select>`, `<table>`) with no Radix or React Aria (ADR-0005), and they're styled only with the semantic Tailwind token names from `src/app/globals.css`. The one exception is `PaymentCard`; see below.

**Public API:** import everything from `@/design-system/primitives`. Icons come from `@/design-system/icons`, and the class joiner comes from `@/design-system/utils/cx`.

**Rules shared by every component**

- Focus: the global `:focus-visible` ring (`--pv-focus`, 2px, offset 2) is never removed.
- Touch: interactive targets are at least 44px (`h-touch`/`min-h-touch`/`size-touch`). List rows are at least 56px. `Button size="sm"` is 36px on fine pointers and 44px on coarse pointers.
- Motion: durations come from `--pv-dur-*`, which drop to 0 under `prefers-reduced-motion`. Spinners and skeletons stop animating (`motion-reduce:animate-none`).
- No `transition: all`. Properties are listed explicitly.
- `"use client"` is used only where state or context needs it: Field and its controls, Switch, RadioGroup, PasswordInput, SuggestionInput/EmailField/PhoneField, Tabs and ChartFrame. Everything else renders on the server.
- Compound components (`Field`, `Card`, `Tabs`) also export their parts by name (`FieldLabel`, `CardTitle`, `TabsList`, …). **In Server Components, use the named parts.** A Server Component can't use dot access (`Field.Label`) on a client module.

## Actions

### Button
`variant`: `primary` (default) | `secondary` | `ghost` | `danger`. `size`: `sm` | `md` (default, 44px) | `lg` (48px). Also takes `leadingIcon`, `trailingIcon` and `loading`.
- With `href`, it renders a Next `<Link>` styled as a button. Use this for navigation; use a plain button for actions.
- States: default, hover, focus-visible, active, disabled (`disabled`), loading.
- Loading shows a spinner and sets `aria-busy` and `aria-disabled`. The button stays focusable, and clicks are ignored, so focus is never lost mid-request.
- `buttonClasses(variant, size)` returns the same styles for other elements.

### IconButton
`label` (required, becomes `aria-label`) and `icon`. `variant` defaults to `ghost`. The hit area is 44×44. States: default, hover, focus, disabled.

## Forms

### Field (compound)
`<Field invalid? required? disabled? id?>` contains `Field.Label`, `Field.Hint` and `Field.Error`, plus one control. The control receives these automatically:
- `id` matches the label's `htmlFor`.
- `aria-describedby` lists the hint id and the error id, but only for parts that are rendered.
- `aria-invalid` is set when a `Field.Error` is rendered or `invalid` is set.
- `required` and `disabled` are passed through.

`Field.Error` shows an alert icon and is `aria-live="polite"`. Use `useFieldControl(props)` to make a custom control Field-aware. Standalone controls (no Field) need their own `aria-label`.

### Input, Textarea, Select
These are native elements using the shared `controlClasses`.
- States: default, hover, focus-visible, disabled, invalid (danger border via `aria-invalid`).
- `Select` is a native `<select>` with a chevron, which gives the best mobile pickers.
- `Textarea` resizes vertically only.

### Checkbox
Props: `label`, `description?`, plus the native checkbox props. The label and box share one hit target of at least 44px. The accessible name is the label alone; the description is linked through `aria-describedby`. States: unchecked, checked, focus, disabled.

### Switch
Props: `label`, `description?`, `checked` / `defaultChecked` and `onCheckedChange`.
- It's a `<button role="switch" aria-checked>` inside a `<label>`, so clicking the label text toggles it.
- Space and Enter toggle it natively.
- Use it for settings that apply immediately. States: off, on, focus, disabled.

### RadioGroup
Props: `legend`, `name`, `options[{value,label,description?,disabled?}]`, `value` / `defaultValue`, `onValueChange` and `error?`.
- Built from a native `<fieldset>`/`<legend>` and radios, so the browser handles arrow-key behaviour.
- The group's error is linked to the fieldset through `aria-describedby`.

### PasswordInput
- Masked by default and set in the mono face, which keeps 0/O and 1/l/I distinct.
- `autoComplete` defaults to `current-password`; pass `new-password` on sign-up or change forms. Spellcheck, autocorrect and autocapitalize are off.
- The reveal toggle is a button with `aria-pressed` and `aria-controls`. Its label stays "Show password"; `aria-pressed` alone conveys the state (WAI-ARIA toggle-button guidance: never change the label and the pressed state together).
- Once revealed, it re-masks itself after **30 s** (`PASSWORD_AUTO_HIDE_MS`). The window restarts each time it's revealed.
- The value is never logged or stored by the component.
- States: masked, revealed, focus, disabled, invalid.

### EmailField / PhoneField (A02, suggestions-ready)
Both wrap `SuggestionInput`.
- **EmailField** sets `type=email`, `inputMode=email` and `autoComplete=email`, with spellcheck and autocapitalize off.
- **PhoneField** sets `type=tel`, `inputMode=tel` and `autoComplete=tel`.

Props: `suggestions?: {value,label?}[]`, `value` / `defaultValue` and `onValueChange`.
- With `suggestions`, the input becomes an ARIA 1.2 combobox: `role=combobox`, `aria-autocomplete=list`, `aria-expanded`, `aria-controls` and `aria-activedescendant`.
- The popup is a listbox labelled by the Field label.
- Filtering is a case-insensitive substring match on value or label. Exact matches are hidden. Phase 06 supplies the data.

Keyboard:
- ArrowDown/ArrowUp open the list and move through it, wrapping at the ends.
- Enter picks the active option. If no option is active, Enter submits the form as usual.
- Escape closes the list.

Pointer picks keep focus in the input. Without `suggestions`, it's a plain input.

## Display

### Badge
`tone`: `neutral` | `accent` | `success` | `warning` | `danger`. The text carries the meaning, never colour alone.

### Card (compound)
- `Card` takes `as?: div|article|section`.
- `Card.Header`, `Card.Body` and `Card.Footer` are layout parts.
- `Card.Title` takes `as?: h2|h3|h4` (default h3) to keep the heading outline correct.
- The style is a quiet raised surface with a hairline border, not a heavy shadow.

### ListRow
Props: `leading?`, `title`, `subtitle?`, `meta?`, `trailing?`.
- With `href` it renders a link, with `onClick` a button, and otherwise a static row.
- It's at least 56px tall, and the title and subtitle truncate.
- States: default, hover/active (sunken), focus.
- Don't put interactive elements in `trailing` when the row itself is a link or button.

### Tabs (compound)
`Tabs` takes `defaultValue`, `value?` and `onValueChange?`. Inside it go `Tabs.List` (needs an `aria-label`), `Tabs.Tab value` and `Tabs.Panel value`.
- Uses **manual activation** (APG). ArrowLeft/ArrowRight, Home and End move focus with a roving tabindex, skipping disabled tabs.
- Enter, Space or a click selects a tab.
- Tabs carry `aria-selected` and `aria-controls`. Panels are `role=tabpanel` with `aria-labelledby` and `tabIndex=0`, and inactive panels are `hidden`.
- For URL sync, control `value` from the route.

### Skeleton
`shape`: `line` | `block` | `circle`. It's decorative (`aria-hidden`), so announce loading separately with a Spinner or with `aria-busy` on the region. The pulse stops under reduced motion.

### Spinner
`label` (default "Loading…"), `size`. It's `role=status` with a visually hidden label. `SpinnerGlyph` is the decorative ring alone.

### Kbd, Divider, VisuallyHidden
- `Kbd` renders `<kbd>` in the mono face.
- `Divider` is a hairline `<hr>`, or `orientation="vertical"` for a `role=separator`. Pass `decorative` to hide it from assistive technology.
- `VisuallyHidden` renders `sr-only` text.

### Avatar / Monogram
`Monogram name size? decorative?` shows initials in a tint picked deterministically (FNV-1a hash of the name) from semantic soft-background/foreground token pairs: accent, success, warning or neutral. Danger is excluded on purpose.
- It's `role=img` labelled with the full name, unless `decorative` is set.
- `Avatar` adds `src?`, which renders an `<img>` with an explicit width and height. It should be same-origin or a blob URL under the CSP.

## Data

### DataTable
Props:
- `caption` (required) and `hideCaption?`
- `columns[{id, header, cell(row), align?, isRowHeader?}]`
- `rows` and `getRowKey`
- `layout`: `stack` (default) | `scroll`
- `emptyMessage?`

Layouts:
- At 768px and wider, it's a real `<table>` with `<caption>`, `th scope=col` and optional `th scope=row`.
- `stack`: below 768px, the same data renders as labelled cards (`<dl>` with header/value pairs). The card title is the row-header column.
- `scroll`: the table stays a table inside its own focusable, labelled `role=region` with `overflow-x-auto`. It never causes page-level overflow.

`align: "end"` gives right-aligned tabular numerals.

### ChartFrame, BarChart, LineChart
- `ChartFrame` props: `title`, `description?`, `data[{label,value}]`, `labelHeader?`, `valueHeader?`, `locale?`, `format?: Intl.NumberFormatOptions`, `headingLevel?`. Put the chart in its children.
- The frame always offers a **"Show data table"** toggle (`aria-expanded`/`aria-controls`) that reveals a real table of the same data.
- `BarChart` and `LineChart` are pure SVG with no chart library. Their props are `data`, `title` (becomes `<title>`), `description?` (becomes `<desc>`, used via `aria-describedby`), `locale`, `format`, and `highlightIndex?` (BarChart only).
- Marks are drawn in a stretched 100×100 viewBox with non-scaling strokes. Axis text is HTML, so it never distorts or shrinks. It's `aria-hidden` because the title, description and data table carry the data.
- Colours: accent for marks, `border-strong` for muted bars, danger for negative bars, and hairline gridlines.

## Money and secrets

### MoneyText
Props: `amount`, `currency` (default `INR`), `locale` (default `en-IN`, which gives lakh/crore grouping), `tone`: `auto` | `neutral`, and `format?`.
- Uses tabular numerals and `Intl.NumberFormat`.
- With `tone="auto"`, negatives keep their minus sign and use the danger colour.
- `formatMoney()` is exported for the same formatting outside the component.

### SecretText
Props: `value`, `revealed` (the parent controls it), `visibleTail?` (for example 4), `label?`.
- Masked, it shows a fixed-length mask (`••••••••`), so the length never leaks. With `visibleTail`, it shows `•••• 4242`.
- **The secret is not in the DOM while masked.** Screen readers hear "Card number hidden, ending in 4 2 4 2".
- The text is mono with `break-all`.

### PaymentCard (front only; the full renderer comes in Phase 08)
Props: `network` (`visa|mastercard|amex|rupay|discover|unknown`), `last4`, `holder`, `expiry`, `bankName`, `tone` (`network` default | `ink` | `paper`).
- Uses the ISO/IEC 7810 ID-1 ratio (`aspect-[85.6/53.98]`) at a fluid width (up to 380px). Text scales with container-query units.
- The number is only ever shown masked as `•••• 4242`.
- It's exposed as one `role=img` with a summary label. Network marks are original typographic wordmarks, not copies of trademarked logos.
- **Documented exception to "tokens only":** card visuals are the main saturated colour in the product. Each network's palette is defined locally in `PaymentCard.tsx` as CSS custom properties (`--card-bg`, `--card-fg`, `--card-muted`, `--card-mark`, `--card-chip`) and used through `var()`.
- Fills are solid, with no gradients. Foreground on background targets at least 7:1 contrast, and muted text targets at least 4.5:1.
- Cards look the same in both themes; a hairline border separates them from the surface.

## Security notes
- `PasswordInput` and `SecretText` never log their values. `SecretText` doesn't render a masked secret into the DOM.
- Tests use synthetic canary values only (`CANARY-SECRET-7f3a`).
- No external assets: icons are inline SVG and fonts are self-hosted.

## Tests
`tests/design-system/primitives/*.test.tsx` (jsdom project) cover states, keyboard behaviour, ARIA wiring and jest-axe checks.
