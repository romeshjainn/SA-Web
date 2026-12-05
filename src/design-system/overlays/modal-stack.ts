/**
 * Module-level registry of open modal <dialog>s. Drives body scroll lock, the dev-only
 * "no modal-on-modal" warning, and lets the toast region follow the top modal so toasts stay
 * interactive and announced (content outside a modal dialog is inert).
 */
const stack: HTMLDialogElement[] = [];
const listeners = new Set<() => void>();
/** Where focus should return when a dialog finishes closing. */
export const returnTargets = new WeakMap<HTMLDialogElement, HTMLElement | null>();

let saved: { overflow: string; paddingRight: string } | null = null;

function lockScroll() {
  const body = document.body;
  const scrollbar = window.innerWidth - document.documentElement.clientWidth;
  saved = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };
  body.style.overflow = "hidden";
  if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
}

function unlockScroll() {
  if (!saved) return;
  document.body.style.overflow = saved.overflow;
  document.body.style.paddingRight = saved.paddingRight;
  saved = null;
}

function emit() {
  for (const l of listeners) l();
}

export function pushModal(dialog: HTMLDialogElement): void {
  if (stack.includes(dialog)) return;
  if (stack.length > 0 && process.env.NODE_ENV !== "production") {
    console.warn(
      "[overlays] A modal opened while another modal is open. Modal-on-modal flows are not allowed " +
        "(docs/design/BRIEF.md); close the first dialog before opening the next.",
    );
  }
  stack.push(dialog);
  if (stack.length === 1) lockScroll();
  emit();
}

export function popModal(dialog: HTMLDialogElement): void {
  const i = stack.indexOf(dialog);
  if (i === -1) return;
  stack.splice(i, 1);
  if (stack.length === 0) unlockScroll();
  emit();
}

export function isRegistered(dialog: HTMLDialogElement): boolean {
  return stack.includes(dialog);
}

export function getTopModal(): HTMLDialogElement | null {
  return stack[stack.length - 1] ?? null;
}

export function subscribeModals(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
