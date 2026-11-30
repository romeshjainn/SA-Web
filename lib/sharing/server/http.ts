import "server-only";

const MAX_JSON_BYTES = 16 * 1024;

export function json(body: unknown, status = 200, headers?: HeadersInit) {
  const response = Response.json(body, { status, headers });
  response.headers.set("Cache-Control", "no-store, max-age=0");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

export function isSameOrigin(request: Request, siteUrl: string): boolean {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin") return false;
  const origin = request.headers.get("origin");
  if (!origin) return fetchSite === "same-origin";
  try {
    return origin === new URL(siteUrl).origin || origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export function isCrossSiteRequest(request: Request, siteUrl: string): boolean {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin") return true;
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return origin !== new URL(siteUrl).origin && origin !== new URL(request.url).origin;
  } catch {
    return true;
  }
}

export async function readJsonBody(request: Request): Promise<{ ok: true; value: unknown } | { ok: false }> {
  const type = request.headers.get("content-type") ?? "";
  if (!/^application\/json(?:\s*;|$)/i.test(type)) return { ok: false };
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > MAX_JSON_BYTES) return { ok: false };
  let text: string;
  try {
    text = await request.text();
  } catch {
    return { ok: false };
  }
  if (text.length > MAX_JSON_BYTES) return { ok: false };
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
}
