# design-system/overlays

Modal and floating UI for Personal Vault, built on native elements (`<dialog>` + `showModal()`, `<button>`), with no third-party overlay library. All components are client components (`"use client"`). They use only semantic tokens (`bg-raised`, `text-muted`, `bg-overlay`, …) and motion tokens (`--pv-dur-*`, `ease-pv`), so durations drop to 0 under `prefers-reduced-motion`.

Import from `@/design-system/overlays`.

## Dialog (compound)

```tsx
<Dialog open={open} onOpenChange={setOpen}>          {/* or defaultOpen (uncontrolled) */}
  <Dialog.Trigger>Rename</Dialog.Trigger>             {/* optional; aria-haspopup="dialog" */}
  <Dialog.Content size="sm|md|lg" initialFocusRef={ref} dismissOnBackdrop>
    <Dialog.Close />                                  {/* no children: × icon, aria-label "Close", top-right */}
    <Dialog.Title>Rename vault</Dialog.Title>         {/* → aria-labelledby */}
    <Dialog.Description>…</Dialog.Description>       {/* → aria-describedby (only when rendered) */}
    …
    <Dialog.Footer><Dialog.Close>Cancel</Dialog.Close>…</Dialog.Footer>
  </Dialog.Content>
</Dialog>
```

How it behaves:
- `showModal()` contains focus and makes the background inert. **Esc** closes. Its keydown is handled first, so a nested menu or tooltip can call `preventDefault()` to keep the dialog open. Native `cancel`/`close` events are synced back to `onOpenChange`.
- Clicking the backdrop closes the dialog, unless `dismissOnBackdrop={false}`. Both the pointer-down and the click must land on the backdrop, so a text selection dragged outside does not close it.
- Initial focus goes to `initialFocusRef`, then to an `[autofocus]` element, then to the first focusable element (the × button is skipped), and finally to the dialog itself.
- Focus returns to the element that opened the dialog. If a dialog is opened from inside a dialog that is closing (for example, an action in the command palette), the new dialog inherits the original return target.
- The body is scroll-locked while any modal is open, with padding added to compensate for the scrollbar width.
- Motion: opacity plus an 8px rise over 180 ms (`data-state="open|closed"`, `@starting-style` for the enter). The exit waits for the computed transition before calling `close()`. It is instant under reduced motion.
- **No modal-on-modal** (BRIEF anti-pattern). Close the first dialog before opening another. In development a `console.warn` fires if a second modal opens while one is open.
- Menus and tooltips inside a dialog are portalled into that dialog (`PortalContainerContext`), because everything outside an open modal is inert.

## Sheet (compound)

The parts are the same as Dialog (`Sheet`, `.Trigger`, `.Content`, `.Title`, `.Description`, `.Footer`, `.Close`), with the same native-dialog base.

- `side="auto"` (default): a bottom sheet below 768px and a right panel from 768px up. `"bottom"` and `"right"` force one side. The resolved side is exposed as `data-side`.
- Bottom sheet: the drag handle is **visual only** (dragging is not implemented); close it with Esc, the backdrop or a Close button. It has `max-height: 90dvh`, scrolls internally with `overscroll-behavior: contain`, and pads the bottom with `env(safe-area-inset-bottom)`.
- `Sheet.Footer` is sticky at the bottom of the scroll area.

## ConfirmDialog

`<ConfirmDialog open onOpenChange title body confirmLabel cancelLabel? tone="default|danger" onConfirm />`

- It has `role="alertdialog"`. With `tone="danger"` the confirm button is red and initial focus goes to **Cancel**.
- `onConfirm` can be async. While it runs, the confirm button is `disabled` and `aria-busy`, and Esc and the backdrop are ignored. The dialog closes when the promise resolves. If it rejects, the dialog stays open and the caller shows the error.

## Tooltip

`<Tooltip content="Copies for 30 seconds" side="top|bottom" delay={400}><IconButton aria-label="Copy password"/></Tooltip>`

- It shows on mouse hover (after `delay`) and on keyboard focus (immediately). It hides on Esc, blur or pointer leave. The tooltip itself can be hovered (WCAG 1.4.13).
- The child gets `aria-describedby`, which points at a hidden copy of the text while closed and at `role="tooltip"` while open.
- Touch pointers never open it, so taps are never blocked.
- **A tooltip is never the only place information lives.** The trigger must already have an accessible name, and anything essential must also be visible elsewhere.
- The child is wrapped in an `inline-flex` span that carries the listeners and the anchor ref, so the child's own ref and handlers are untouched.

## DropdownMenu (compound)

```tsx
<DropdownMenu>
  <DropdownMenu.Trigger aria-label="Card actions" tone="ghost">…</DropdownMenu.Trigger>
  <DropdownMenu.Content side="bottom" align="end">
    <DropdownMenu.Item onSelect={edit}>Edit</DropdownMenu.Item>
    <DropdownMenu.Item disabled>Archive</DropdownMenu.Item>
    <DropdownMenu.Separator />
    <DropdownMenu.Item tone="danger" onSelect={askDelete}>Delete</DropdownMenu.Item>
  </DropdownMenu.Content>
</DropdownMenu>
```

- It follows the WAI-ARIA menu button pattern. The trigger has `aria-haspopup="menu"`, `aria-expanded` and `aria-controls`. The content has `role="menu"` and is labelled by the trigger. Items are `role="menuitem"` and use roving focus.
- Keys: on the trigger, ↓ or Enter/Space opens on the first item and ↑ opens on the last. Inside the menu, ↑/↓ wrap and skip disabled items, Home and End jump to the ends, and typing a letter jumps to the next match (repeating the same letter cycles through matches). Esc closes and returns focus to the trigger. Tab closes and focus continues from the trigger. A pointer-down outside the menu closes it.
- Selecting an item closes the menu, returns focus to the trigger and then calls `onSelect`, so a ConfirmDialog opened from it returns focus to the trigger.
- Positioning uses `computePosition` (`position.ts`): it flips above when there is no room below, clamps into the viewport, and limits the height to the available space (the menu scrolls).

## Toasts (`Notifier`)

```tsx
<ToastProvider max={3}>{app}</ToastProvider>
const { toast, dismiss } = useToast();          // implements @/core/notifications Notifier
toast({ title: "Copied", description: "Clears in 30 seconds", tone: "success", action: { label: "Undo", run }, duration: 5000 });
```

- One `role="region"` labelled "Notifications". Announcements go through hidden live regions: polite for neutral, success and warning, and **assertive for danger**.
- The default duration is 5000 ms, and `duration: 0` keeps the toast until it is dismissed. All timers pause while the stack is hovered or has focus, and resume with the remaining time.
- Each toast has a dismiss button (`aria-label="Dismiss notification"`) and an optional action, which runs and then dismisses the toast. At most `max` (3) are visible, and the oldest is dropped.
- Layout: bottom-centre on mobile and bottom-right from 768px. The vertical offset is `calc(var(--pv-bottom-offset, 0px) + env(safe-area-inset-bottom) + 1rem)`. The app shell sets `--pv-bottom-offset` to the height of the bottom nav.
- While a modal is open, the region is portalled into the top modal so it stays interactive and announced.
- **Privacy:** never put vault secrets in toast text (Phase 15 rule).

## CommandPalette

```tsx
const [open, setOpen] = useState(false);
useCommandPaletteShortcut(() => setOpen((o) => !o));    // Ctrl+K / Cmd+K
<CommandPalette open={open} onOpenChange={setOpen}
  actions={registry.quickActions()} routes={registry.routes()}
  sources={memoisedSources}                             // (query, signal) => Promise<{ group, items }[]>
  onNavigate={(href) => router.push(href)} />
```

- The input has `role="combobox"` with `aria-controls`, `aria-activedescendant` and `aria-autocomplete="list"`. Results are a `role="listbox"` of `role="group"` sections: "Quick actions", "Navigate", then each source's groups.
- Matching is a subsequence fuzzy match (`fuzzy.ts`) on the label, keywords and hint. Matched letters are highlighted. Results are ranked by contiguous runs, word starts and prefix.
- Keys: ↑/↓ wrap, Enter runs the active item, and Esc closes. Pointer hover moves the active item and a click runs it. An item with `run` calls it; otherwise `onNavigate(href)` is called. The palette closes first.
- `sources` are debounced (150 ms) and aborted when the query changes. Only the latest query's results are shown, and a rejected source is ignored. A `role="status"` line reads "Searching…" while sources are pending and a result count otherwise. Keep the `sources` array stable (memoise it).
- Empty state: "No matches for “q”. Try fewer letters or another word."
- It is a full-screen sheet on mobile (with top safe-area padding and a visible Cancel button) and a centred dialog on desktop. It does **not** import the module registry; the shell passes the data in.

## States

| Component | default | hover | focus | active/open | disabled | loading |
|---|---|---|---|---|---|---|
| Dialog / Sheet | closed (not rendered) | — | contained in the dialog, initial focus as above | `data-state=open`; backdrop `bg-overlay` | — | — |
| ConfirmDialog | — | button hover tones | Cancel (danger) or Confirm | — | buttons disabled while busy | `aria-busy` on confirm |
| Tooltip | hidden (text kept for `aria-describedby`) | shows after delay | shows immediately | — | — | — |
| DropdownMenu item | text / `text-danger` | `bg-sunken` | `bg-sunken` + focus ring | menu open: trigger `aria-expanded=true` | `aria-disabled`, 50% opacity | — |
| Toast | tone bar on the left edge | pauses timers | pauses timers | — | — | — |
| CommandPalette option | — | becomes active | input keeps focus; active = `aria-selected` + `bg-sunken` | — | — | "Searching…" status |

## Files

`dialog.tsx`, `sheet.tsx` and `confirm-dialog.tsx` are built on `modal.tsx` (the shared root, surface and parts) and `modal-stack.ts` (the open-modal registry, scroll lock and dev warning). `popover.tsx` is the floating layer used by the menu and tooltip; its positioning lives in `position.ts`. The other files are `tooltip.tsx`, `dropdown-menu.tsx`, `toast.tsx` and `command-palette.tsx` (with `fuzzy.ts`). `portal.tsx` holds the portal and its container context, and `hooks.ts` holds `useMediaQuery` and `useIsClient`.

Buttons inside overlays are the shared `Button` / `IconButton` from `@/design-system/primitives` (the `tone` prop on triggers and `.Close` maps to `ButtonVariant`); icons come from `@/design-system/icons`, the class joiner from `@/design-system/utils/cx`, and initial-focus lookup uses `getTabbable` from `@/design-system/a11y/tabbable`. `CommandPalette` renders `QuickAction.icon` / `ModuleRoute.icon` (and `PaletteItem.icon`) by name via `getIcon`; unknown names render no icon.

## Security notes

- Overlays render only the text they are given. No `dangerouslySetInnerHTML` is used, and no network or storage is touched.
- Toast and tooltip text is visible on screen and announced, so it must never contain secrets.
- The only inline `style` is on the popover (top, left and max-height for positioning), which the CSP's `style-src-attr` allows.

## Known limitations

- The bottom-sheet drag handle is visual only.
- The toast region remounts when it moves into or out of a modal. A toast created in the same frame as a modal opens may not be announced.
- Popovers (menus and tooltips) portalled to `<body>` sit outside page landmarks. axe's best-practice `region` rule flags this, and the tests turn that one rule off; all WCAG rules stay on.
