/** Reminder sources let modules contribute due dates (card expiry, insurance renewal, …). Phase 15. */
export interface ReminderCandidate {
  id: string;
  moduleId: string;
  recordId: string;
  title: string;
  /** ISO date (YYYY-MM-DD) or datetime. */
  dueAt: string;
  kind: "expiry" | "renewal" | "payment" | "custom";
}

export interface ReminderSource {
  moduleId: string;
  collect(): Promise<ReminderCandidate[]> | ReminderCandidate[];
}
