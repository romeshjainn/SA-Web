import type { Page } from "@playwright/test";

/** Prefix of every synthetic secret (scripts/seed-synthetic.mjs, unit tests). */
export const CANARY_PREFIX = "CANARY-";

export interface CanaryFinding {
  location: "url" | "html" | "localStorage" | "sessionStorage";
  key?: string;
}

/**
 * Scans the places a plaintext secret must never appear in the browser: the URL, the rendered
 * HTML, localStorage and sessionStorage. Returns where a canary was found (never the value).
 */
export async function scanForCanaries(page: Page, prefix = CANARY_PREFIX): Promise<CanaryFinding[]> {
  const findings: CanaryFinding[] = [];
  if (page.url().includes(prefix)) findings.push({ location: "url" });
  if ((await page.content()).includes(prefix)) findings.push({ location: "html" });

  const storageHits = await page.evaluate((needle) => {
    const hits: { location: "localStorage" | "sessionStorage"; key: string }[] = [];
    const scan = (store: Storage, location: "localStorage" | "sessionStorage") => {
      for (let i = 0; i < store.length; i += 1) {
        const key = store.key(i);
        if (key === null) continue;
        const value = store.getItem(key) ?? "";
        if (key.includes(needle) || value.includes(needle)) hits.push({ location, key });
      }
    };
    scan(window.localStorage, "localStorage");
    scan(window.sessionStorage, "sessionStorage");
    return hits;
  }, prefix);

  return [...findings, ...storageHits];
}
