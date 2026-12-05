import { readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";

const ORIGIN = "https://vault.test";
const SOURCE = readFileSync(join(__dirname, "..", "..", "public", "sw.js"), "utf8");

type Handler = (event: unknown) => void;

/** Minimal Cache Storage fake keyed by pathname. */
function createCaches() {
  const stores = new Map<string, Map<string, Response>>();
  const pathOf = (key: string | Request) =>
    new URL(typeof key === "string" ? key : key.url, ORIGIN).pathname;
  return {
    stores,
    api: {
      open: async (name: string) => {
        if (!stores.has(name)) stores.set(name, new Map());
        const store = stores.get(name)!;
        return { put: async (key: string, res: Response) => void store.set(pathOf(key), res) };
      },
      keys: async () => [...stores.keys()],
      delete: async (name: string) => stores.delete(name),
      match: async (key: string, opts?: { cacheName?: string }) => {
        const names = opts?.cacheName ? [opts.cacheName] : [...stores.keys()];
        for (const n of names) {
          const hit = stores.get(n)?.get(pathOf(key));
          if (hit) return hit.clone();
        }
        return undefined;
      },
    },
  };
}

function loadWorker(fetchImpl: (req: Request) => Promise<Response>) {
  const listeners = new Map<string, Handler>();
  const caches = createCaches();
  const self = {
    location: { origin: ORIGIN },
    addEventListener: (type: string, fn: Handler) => listeners.set(type, fn),
    skipWaiting: jest.fn(),
    clients: { claim: jest.fn(async () => undefined) },
  };
  const fetchMock = jest.fn(async (input: Request | { url: string }) =>
    fetchImpl(input instanceof Request ? input : new Request(new URL(input.url, ORIGIN))),
  );
  vm.runInNewContext(SOURCE, {
    self,
    caches: caches.api,
    fetch: fetchMock,
    Request: class extends Request {
      constructor(input: string, init?: RequestInit) {
        super(new URL(input, ORIGIN), init);
      }
    },
    Response,
    URL,
    Promise,
  });

  const dispatch = async (type: string, extra: Record<string, unknown> = {}) => {
    let waited: Promise<unknown> | undefined;
    let responded: Promise<Response> | undefined;
    listeners.get(type)?.({
      ...extra,
      waitUntil: (p: Promise<unknown>) => (waited = p),
      respondWith: (p: Promise<Response>) => (responded = p),
    });
    await waited;
    return responded;
  };
  return { self, caches, fetchMock, dispatch };
}

const ok = (body: string, headers: Record<string, string> = {}) =>
  new Response(body, { status: 200, headers });

describe("public/sw.js", () => {
  it("precaches only /offline and icons on install", async () => {
    // Mirrors production: HTML is no-store (per-request CSP nonce), static icons are not.
    const { caches, dispatch } = loadWorker(async (req) => {
      const path = new URL(req.url).pathname;
      return path === "/offline"
        ? ok("offline", { "cache-control": "private, no-cache, no-store" })
        : ok(path, { "cache-control": "public, max-age=0" });
    });
    await dispatch("install");
    const names = [...caches.stores.keys()];
    expect(names).toEqual(["pv-shell-v1"]);
    const keys = [...caches.stores.get("pv-shell-v1")!.keys()].sort();
    expect(keys).toContain("/offline");
    expect(keys.every((k) => k === "/offline" || k.startsWith("/icons/"))).toBe(true);
  });

  it("refuses to precache an icon served with no-store", async () => {
    const { dispatch } = loadWorker(async () => ok("x", { "cache-control": "no-store" }));
    await expect(dispatch("install")).rejects.toThrow(/not cacheable/);
  });

  it("does not intercept /api/* or cross-origin requests", async () => {
    const { dispatch, fetchMock } = loadWorker(async () => ok("{}"));
    for (const url of [`${ORIGIN}/api/health`, `${ORIGIN}/api`, "https://other.test/x"]) {
      const responded = await dispatch("fetch", { request: { method: "GET", mode: "cors", url } });
      expect(responded).toBeUndefined();
    }
    const nav = await dispatch("fetch", {
      request: { method: "GET", mode: "navigate", url: `${ORIGIN}/api/health` },
    });
    expect(nav).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("serves navigations from the network without caching them", async () => {
    const { dispatch, caches } = loadWorker(async () => ok("page"));
    const res = await dispatch("fetch", {
      request: { method: "GET", mode: "navigate", url: `${ORIGIN}/vault` },
    });
    expect(await res!.text()).toBe("page");
    expect(caches.stores.size).toBe(0);
  });

  it("falls back to the precached offline page when the network fails", async () => {
    let online = true;
    const { dispatch } = loadWorker(async (req) => {
      if (!online) throw new TypeError("Failed to fetch");
      return ok(new URL(req.url).pathname === "/offline" ? "OFFLINE PAGE" : "icon");
    });
    await dispatch("install");
    online = false;
    const res = await dispatch("fetch", {
      request: { method: "GET", mode: "navigate", url: `${ORIGIN}/anything` },
    });
    expect(await res!.text()).toBe("OFFLINE PAGE");
  });

  it("deletes old pv-shell caches and claims clients on activate", async () => {
    const { dispatch, caches, self } = loadWorker(async () => ok(""));
    await caches.api.open("pv-shell-v0");
    await caches.api.open("pv-shell-v1");
    await caches.api.open("unrelated");
    await dispatch("activate");
    expect([...caches.stores.keys()].sort()).toEqual(["pv-shell-v1", "unrelated"]);
    expect(self.clients.claim).toHaveBeenCalled();
  });

  it("skips waiting only for a same-origin SKIP_WAITING message", async () => {
    const { dispatch, self } = loadWorker(async () => ok(""));
    await dispatch("message", { origin: "https://evil.test", data: { type: "SKIP_WAITING" } });
    await dispatch("message", { origin: ORIGIN, data: { type: "OTHER" } });
    expect(self.skipWaiting).not.toHaveBeenCalled();
    await dispatch("message", { origin: ORIGIN, data: { type: "SKIP_WAITING" } });
    expect(self.skipWaiting).toHaveBeenCalledTimes(1);
  });
});
