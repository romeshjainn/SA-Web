import type { CustomFieldsProblem } from "@/lib/cards";

export function focusField(id: string) {
  const element = document.getElementById(id);
  if (!element) return;
  const target = element.matches("input, select, textarea, button")
    ? element
    : element.querySelector<HTMLElement>("input, select, textarea, button:not([disabled])");
  (target ?? element).focus();
}

export function focusCustomField(scopeId: string, problem: CustomFieldsProblem) {
  document
    .getElementById(scopeId)
    ?.querySelector<HTMLInputElement>(`[aria-label="Custom field ${problem.index + 1} ${problem.part}"]`)
    ?.focus();
}
