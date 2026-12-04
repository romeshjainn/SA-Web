"use client";

import { useEffect, useState } from "react";
import { generateVaultKey } from "@/lib/crypto/keys";
import { buildSampleData } from "@/lib/sample-data";
import { VaultSessionProvider } from "@/lib/vault/session-provider";
import { VaultStoreProvider, type VaultProviderDeps } from "@/lib/vault-store";
import { CreditCardsView } from "@/components/credit-cards/credit-cards-view";
import { createFakeEngine, createFakeServices, encryptedRow, USER_ID } from "@/tests/store/fake-engine";

export default function Harness() {
  const [deps, setDeps] = useState<VaultProviderDeps | null>(null);
  useEffect(() => {
    void (async () => {
      const key = await generateVaultKey();
      const docs = buildSampleData("Asha Rao").creditCards;
      const rows = await Promise.all(docs.map((d) => encryptedRow(key, "creditCards", d)));
      const engine = createFakeEngine(rows);
      const services = createFakeServices();
      setDeps({ userId: USER_ID, getVaultKey: () => key, createEngine: () => engine, createServices: () => services });
    })();
  }, []);
  if (!deps) return null;
  return (
    <VaultSessionProvider userId={USER_ID} cache={null}>
    <div id="harness" className="fixed inset-0 z-50 overflow-y-auto bg-background">
    <VaultStoreProvider deps={deps}>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-4 pb-28 md:px-6 md:pt-5 md:pb-12 lg:px-8">
        <CreditCardsView />
      </main>
    </VaultStoreProvider>
    </div>
    </VaultSessionProvider>
  );
}
