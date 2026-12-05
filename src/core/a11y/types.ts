/** Accessibility utility contracts (implemented in src/design-system/a11y, Phase 02). */
export type Politeness = "polite" | "assertive";

export interface Announcer {
  announce(message: string, politeness?: Politeness): void;
}
