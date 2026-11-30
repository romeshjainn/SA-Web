// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { generateVaultKey } from "@/lib/crypto/keys";
import type { SecurityResetReason } from "@/lib/sync/types";
import { createFakeEngine, createFakeServices, encryptedRow, USER_ID } from "../store/fake-engine";

vi.mock("next/navigation", () => ({ usePathname: () => "/notes" }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({}) }));

const { VaultStoreProvider, useVault } = await import("@/lib/vault-store");
const { VaultContent } = await import("@/components/layout/vault-content");

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function Notes() {
  const { notes } = useVault();
  return (
    <ul>
      {notes.map((note) => (
        <li key={note.id}>{note.title}</li>
      ))}
    </ul>
  );
}

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

describe("VaultStoreProvider session handling", () => {
  it("wipes decrypted items and shows the session-ended screen when the engine reports a revoked session", async () => {
    const key = await generateVaultKey();
    const row = await encryptedRow(key, "notes", { id: "nt-1", title: "Top secret" });
    const resetListeners = new Set<(reason: SecurityResetReason) => void>();
    const engine = Object.assign(createFakeEngine([row]), {
      offlineEnabled: false,
      setOfflineEnabled: async () => undefined,
      cacheAttachment: async () => false,
      onSecurityReset: (listener: (reason: SecurityResetReason) => void) => {
        resetListeners.add(listener);
        return () => resetListeners.delete(listener);
      },
    });
    const deps = {
      userId: USER_ID,
      getVaultKey: () => key,
      createEngine: () => engine,
      createServices: () => createFakeServices(),
    };
    await act(async () => {
      root.render(
        <VaultStoreProvider deps={deps}>
          <VaultContent>
            <Notes />
          </VaultContent>
        </VaultStoreProvider>,
      );
    });
    await vi.waitFor(() => expect(container.textContent).toContain("Top secret"));

    await act(async () => {
      for (const listener of resetListeners) listener("keyring_changed");
    });
    expect(container.textContent).toContain("Top secret");

    await act(async () => {
      for (const listener of resetListeners) listener("session_revoked");
    });
    expect(container.textContent).not.toContain("Top secret");
    expect(container.textContent).toContain("Sign in again");
  });
});
