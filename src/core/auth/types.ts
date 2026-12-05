/**
 * Account authentication contract (separate from vault unlocking; docs/security/AUTH_DESIGN.md, Phase 03).
 * The server only ever sees `authKey` (derived client-side), never the master password or vault keys.
 */
export type AccountState = "signed_out" | "signed_in_locked" | "unlocked";

export interface SessionInfo {
  id: string;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  label: string;
  current: boolean;
}

export interface AuthService {
  readonly state: AccountState;
  signUp(email: string, masterPassword: string): Promise<{ recoveryKey: string }>;
  signIn(email: string, masterPassword: string): Promise<void>;
  unlock(masterPassword: string): Promise<void>;
  lock(reason: "manual" | "idle" | "hidden"): void;
  signOut(): Promise<void>;
  /** Re-authentication gate for sensitive actions; resolves when a fresh proof was accepted. */
  reauthenticate(masterPassword: string): Promise<void>;
  listSessions(): Promise<SessionInfo[]>;
  revokeSession(id: string): Promise<void>;
  subscribe(listener: (state: AccountState) => void): () => void;
}
