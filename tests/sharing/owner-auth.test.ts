import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

const { authorizeOwnerWith } = await import("@/lib/sharing/server/auth");
const { isCrossSiteRequest, isSameOrigin } = await import("@/lib/sharing/server/http");

const SITE = "https://vault.example";
const USER = "11111111-1111-4111-8111-111111111111";

type Client = Parameters<typeof authorizeOwnerWith>[1];

function client({ user = true, active = true as boolean | null, rpcError = false } = {}) {
  const rpc = vi.fn(async () => (rpcError ? { data: null, error: { message: "down" } } : { data: active, error: null }));
  const fake = {
    auth: { getUser: async () => (user ? { data: { user: { id: USER } }, error: null } : { data: { user: null }, error: { message: "no" } }) },
    rpc,
  };
  return { fake: fake as unknown as Client, rpc };
}

function request(headers: Record<string, string> = {}) {
  return new Request(`${SITE}/api/shares`, { method: "POST", headers });
}

async function errorOf(response: Response) {
  return ((await response.json()) as { error: string }).error;
}

describe("authorizeOwnerWith", () => {
  it("accepts a same-origin request from a live session", async () => {
    const { fake, rpc } = client();
    const result = await authorizeOwnerWith(request({ origin: SITE, "sec-fetch-site": "same-origin" }), fake, { mutation: true, siteUrl: SITE });
    expect(result.ok && result.userId).toBe(USER);
    expect(rpc).toHaveBeenCalledWith("vault_session_active");
  });

  it("blocks cross-site mutations before touching auth", async () => {
    const { fake, rpc } = client();
    const result = await authorizeOwnerWith(request({ origin: "https://evil.example", "sec-fetch-site": "cross-site" }), fake, {
      mutation: true,
      siteUrl: SITE,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.response.status).toBe(403);
      expect(await errorOf(result.response)).toBe("forbidden");
    }
    expect(rpc).not.toHaveBeenCalled();
  });

  it("rejects signed-out and revoked sessions with 401", async () => {
    for (const options of [{ user: false }, { active: false }, { active: null }]) {
      const { fake } = client(options);
      const result = await authorizeOwnerWith(request({ origin: SITE }), fake, { mutation: false, siteUrl: SITE });
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.response.status).toBe(401);
        expect(await errorOf(result.response)).toBe("unauthorized");
        expect(result.response.headers.get("Cache-Control")).toContain("no-store");
      }
    }
  });

  it("reports 503 when the session check itself fails", async () => {
    const { fake } = client({ rpcError: true });
    const result = await authorizeOwnerWith(request(), fake, { mutation: false, siteUrl: SITE });
    expect(!result.ok && result.response.status).toBe(503);
  });
});

describe("origin checks", () => {
  it("requires same-origin for owner mutations", () => {
    expect(isSameOrigin(request({ origin: SITE }), SITE)).toBe(true);
    expect(isSameOrigin(request({ "sec-fetch-site": "same-origin" }), SITE)).toBe(true);
    expect(isSameOrigin(request(), SITE)).toBe(false);
    expect(isSameOrigin(request({ origin: "https://evil.example" }), SITE)).toBe(false);
    expect(isSameOrigin(request({ origin: SITE, "sec-fetch-site": "same-site" }), SITE)).toBe(false);
  });

  it("flags cross-site browser requests to the public access endpoint", () => {
    expect(isCrossSiteRequest(request(), SITE)).toBe(false);
    expect(isCrossSiteRequest(request({ origin: SITE, "sec-fetch-site": "same-origin" }), SITE)).toBe(false);
    expect(isCrossSiteRequest(request({ "sec-fetch-site": "cross-site" }), SITE)).toBe(true);
    expect(isCrossSiteRequest(request({ origin: "https://evil.example" }), SITE)).toBe(true);
    expect(isCrossSiteRequest(request({ origin: "null" }), SITE)).toBe(true);
  });
});
