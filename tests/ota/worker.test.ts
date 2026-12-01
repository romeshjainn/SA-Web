import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { OTA_STATE_CACHE, otaBundleCache, SHELL_CACHE, STATIC_CACHE } from "@/lib/pwa/sw-rules";
import { assetRequest, html, loadServiceWorker, makeResponse, navRequest, ORIGIN } from "../pwa/sw-harness";

type Reply = { ok: boolean; reason?: string; status?: string; confirmed?: { id: string } | null };

const CLIENT = "client-1";
const A = "aaaaaaa-1";
const B = "bbbbbbb-2";
const chunk = (id: string) => `/_next/static/chunks/${id}.js`;
const body = (id: string) => `code ${id}`;
const sha = (text: string) => createHash("sha256").update(text).digest("hex");

function setup(first = A) {
  const server = { build: first, online: true, status: 200, corrupt: false, minNative: 1, channel: "production", signedIn: true, pageBuild: "" };
  const sw = loadServiceWorker(async (input, init) => {
    if (!server.online) throw new TypeError("offline");
    const url = new URL(typeof input === "string" ? input : (input as { url: string }).url);
    if (url.pathname === "/ota/manifest.json") {
      const manifest = {
        schema: 1,
        id: server.build,
        version: "0.1.0",
        commit: server.build.slice(0, 7),
        builtAt: "2026-12-01T10:00:00.000Z",
        channel: server.channel,
        minNativeApi: server.minNative,
        assets: { [chunk(server.build)]: sha(body(server.build)) },
      };
      return makeResponse(JSON.stringify(manifest), { headers: { "content-type": "application/json" } });
    }
    if (url.pathname.startsWith("/_next/static/")) {
      if (url.pathname !== chunk(server.build)) return makeResponse("", { status: 404 });
      return makeResponse(server.corrupt ? "tampered" : body(server.build), { headers: { "content-type": "text/javascript" } });
    }
    if (!server.signedIn) return makeResponse("login", { headers: { "content-type": "text/html" }, redirected: true });
    const build = server.pageBuild || server.build;
    const headers = (input as { headers?: Headers }).headers ?? new Headers(init?.headers);
    if (headers.get("rsc")) return makeResponse(`rsc ${build}`, { headers: { "content-type": "text/x-component", "x-vault-build": build } });
    return makeResponse(`page ${build}`, {
      status: server.status,
      headers: { "content-type": "text/html", "x-vault-build": build, "x-vault-min-native": String(server.minNative) },
    });
  });
  const send = async (type: string, runningId: string, nativeApi = 1) =>
    (await sw.message({ type, runningId, channel: "production", nativeApi, urls: ["/", "/notes"] }, { id: CLIENT }))[0] as Reply;
  const visit = async (path = "/") => {
    const response = (await sw.fetch(navRequest(path)).settled())!;
    return { status: response.status, text: await response.text() };
  };
  const asset = async (id: string) => (await sw.fetch(assetRequest(chunk(id))).settled())!;
  const transition = async (path: string, clientId = CLIENT, headers: Record<string, string> = {}) => {
    const request = navRequest(path, { mode: "cors", destination: "", headers: { rsc: "1", ...headers } });
    return (await sw.fetch(request, { clientId }).settled())?.text();
  };
  return { server, sw, send, visit, asset, transition };
}

async function withConfirmedA() {
  const env = setup();
  await env.visit();
  expect((await env.send("OTA_CONFIRM", A)).confirmed?.id).toBe(A);
  return env;
}

describe("OTA worker", () => {
  it("leaves the web app untouched until the native app opts in", async () => {
    const { sw, visit } = setup();
    await visit();
    expect(await sw.caches.keys()).toEqual([]);
  });

  it("downloads, applies on the next launch, confirms and drops the old bundle", async () => {
    const { server, sw, send, visit } = await withConfirmedA();
    expect((await send("OTA_CHECK", A)).status).toBe("current");
    server.build = B;
    expect((await send("OTA_CHECK", A)).status).toBe("available");
    expect((await send("OTA_STAGE", A)).status).toBe("ready");
    expect((await send("OTA_CHECK", A)).confirmed?.id).toBe(A);
    expect((await visit()).text).toBe(`page ${B}`);
    expect((await send("OTA_CHECK", B)).status).toBe("installing");
    expect((await send("OTA_CONFIRM", B)).confirmed?.id).toBe(B);
    expect((await send("OTA_CHECK", B)).status).toBe("current");
    expect(await sw.caches.has(otaBundleCache(A))).toBe(false);
  });

  it("keeps serving the old build's chunks until the new one is confirmed", async () => {
    const { server, send, asset } = await withConfirmedA();
    server.build = B;
    await send("OTA_CHECK", A);
    await send("OTA_STAGE", A);
    expect(await (await asset(A)).text()).toBe(body(A));
  });

  it("refuses a corrupted download and keeps the confirmed build", async () => {
    const { server, send } = await withConfirmedA();
    server.build = B;
    server.corrupt = true;
    await send("OTA_CHECK", A);
    expect(await send("OTA_STAGE", A)).toMatchObject({ ok: false, reason: "integrity" });
    expect(await send("OTA_CHECK", A)).toMatchObject({ status: "available", confirmed: { id: A } });
    server.corrupt = false;
    expect((await send("OTA_STAGE", A)).status).toBe("ready");
  });

  it("blocks a tampered chunk of a build launched before it was staged", async () => {
    const { server, visit, asset, sw } = await withConfirmedA();
    server.build = B;
    server.corrupt = true;
    await visit();
    expect((await asset(B)).type).toBe("error");
    expect(await sw.caches.stores.get(STATIC_CACHE)?.match(ORIGIN + chunk(B))).toBeUndefined();
    expect((await visit()).text).toBe(`page ${A}`);
  });

  it("rolls back after two boots that were never confirmed", async () => {
    const { server, send, visit, asset } = await withConfirmedA();
    server.build = B;
    expect((await visit()).text).toBe(`page ${B}`);
    expect((await visit()).text).toBe(`page ${B}`);
    expect((await visit()).text).toBe(`page ${A}`);
    expect((await visit("/notes")).text).toBe(`page ${A}`);
    expect(await (await asset(A)).text()).toBe(body(A));
    expect(await send("OTA_CHECK", A)).toMatchObject({ status: "rolled-back", confirmed: { id: A } });
    server.build = "ccccccc-3";
    expect((await visit()).text).toBe("page ccccccc-3");
  });

  it("does not count boots the user left early, and rolls back at once after a reported crash", async () => {
    const { server, send, visit } = await withConfirmedA();
    server.build = B;
    for (let boot = 0; boot < 4; boot += 1) {
      expect((await visit()).text).toBe(`page ${B}`);
      await send("OTA_CANCEL", B);
    }
    await send("OTA_FAIL", B);
    expect((await visit()).text).toBe(`page ${A}`);
  });

  it("ignores crash reports from the confirmed build", async () => {
    const { send, visit } = await withConfirmedA();
    await send("OTA_FAIL", A);
    expect((await visit()).text).toBe(`page ${A}`);
  });

  it("holds updates that need a newer APK", async () => {
    const { server, send, visit } = await withConfirmedA();
    server.build = B;
    server.minNative = 2;
    expect((await visit()).text).toBe(`page ${A}`);
    expect((await send("OTA_CHECK", A)).status).toBe("incompatible");
    expect((await send("OTA_CHECK", A, 2)).status).toBe("available");
    expect((await visit()).text).toBe(`page ${B}`);
  });

  it("keeps an open session on its build when a new deployment goes live", async () => {
    const { server, transition } = await withConfirmedA();
    expect(await transition("/notes?_rsc=x")).toBe(`rsc ${A}`);
    server.build = B;
    expect(await transition("/notes?_rsc=x")).toBe(`rsc ${A}`);
    expect(await transition("/notes?_rsc=x", "another-client")).toBe(`rsc ${B}`);
    expect(await transition("/vehicle?_rsc=x")).toBe(`rsc ${B}`);
    expect(await transition("/notes?id=1&_rsc=x")).toBeUndefined();
    expect(await transition("/notes?_rsc=x", CLIENT, { "next-router-prefetch": "1" })).toBeUndefined();
  });

  it("stops pinning once the new build runs, and never hides a sign-out redirect", async () => {
    const { server, send, transition } = await withConfirmedA();
    server.build = B;
    server.signedIn = false;
    expect(await transition("/notes?_rsc=x")).toBe("login");
    server.signedIn = true;
    await send("OTA_CONFIRM", B);
    expect(await transition("/notes?_rsc=x")).toBe(`rsc ${B}`);
  });

  it("rejects another channel's bundle", async () => {
    const { server, send } = await withConfirmedA();
    server.build = B;
    server.channel = "preview";
    expect(await send("OTA_CHECK", A)).toMatchObject({ ok: false, reason: "wrong-channel" });
  });

  it("does not stage while a deployment is switching over", async () => {
    const { server, send } = await withConfirmedA();
    server.build = B;
    server.pageBuild = A;
    await send("OTA_CHECK", A);
    expect(await send("OTA_STAGE", A)).toMatchObject({ ok: false, reason: "build-changed" });
  });

  it("does not confirm without a signed-in shell to fall back to", async () => {
    const { server, send } = setup();
    server.signedIn = false;
    expect(await send("OTA_CONFIRM", A)).toMatchObject({ ok: false, reason: "no-shell" });
    expect((await send("OTA_CHECK", A)).confirmed).toBeNull();
  });

  it("serves the confirmed build when the server fails", async () => {
    const { server, visit } = await withConfirmedA();
    server.status = 500;
    expect(await visit()).toEqual({ status: 200, text: `page ${A}` });
  });

  it("opens the last confirmed build offline only while offline access is on", async () => {
    const { server, sw, visit } = await withConfirmedA();
    server.build = B;
    await visit();
    server.online = false;
    expect((await visit("/notes")).status).toBe(503);
    await (await sw.caches.open(SHELL_CACHE)).put(`${ORIGIN}/notes`, html("mixed shell"));
    expect(await visit("/notes")).toEqual({ status: 200, text: `page ${A}` });
  });

  it("survives a service worker update and is removed with the other caches", async () => {
    const { sw, send } = await withConfirmedA();
    await sw.activate();
    expect(await sw.caches.has(otaBundleCache(A))).toBe(true);
    await sw.message({ type: "CLEAR_CACHES" });
    expect(await sw.caches.has(OTA_STATE_CACHE)).toBe(false);
    expect(await sw.caches.has(otaBundleCache(A))).toBe(false);
    expect((await send("OTA_CONFIRM", A)).confirmed?.id).toBe(A);
  });

  it("ignores malformed messages", async () => {
    const { sw } = setup();
    expect(await sw.message({ type: "OTA_CHECK" })).toEqual([]);
    expect(await sw.message({ type: "toString", runningId: A, channel: "x", nativeApi: 1, urls: [] })).toEqual([]);
  });
});
