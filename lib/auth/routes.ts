import { sessionEndedPath } from "@/lib/auth/messages";
import { loginPathFor, sanitizeNext } from "@/lib/auth/redirect";

export type RouteAccess = "bypass" | "guest" | "protected-api" | "protected";

export type ProxyDecision =
  | { type: "next" }
  | { type: "redirect"; location: string }
  | { type: "unauthorized" };

const BYPASS_EXACT = new Set(["/sw.js", "/manifest.webmanifest", "/robots.txt", "/favicon.ico", "/api/health", "/ota/manifest.json", "/api/shares/access"]);
const BYPASS_PREFIXES = ["/s", "/api/cron"];
const GUEST_ROUTES = ["/login"];

function matches(pathname: string, route: string) {
  return pathname === route || pathname.startsWith(`${route}/`);
}

export function classifyPath(pathname: string): RouteAccess {
  if (BYPASS_EXACT.has(pathname) || BYPASS_PREFIXES.some((prefix) => matches(pathname, prefix))) return "bypass";
  if (GUEST_ROUTES.some((route) => matches(pathname, route))) return "guest";
  if (matches(pathname, "/api")) return "protected-api";
  return "protected";
}

export function needsSession(pathname: string) {
  return classifyPath(pathname) !== "bypass";
}

export function isClientTransition(method: string, pathname: string, headers: Pick<Headers, "get" | "has">) {
  return (
    method === "GET" &&
    classifyPath(pathname) === "protected" &&
    headers.get("sec-fetch-dest") === "empty" &&
    headers.get("sec-fetch-site") === "same-origin" &&
    !headers.has("next-action")
  );
}

type DecideInput = {
  pathname: string;
  search: string;
  isAuthenticated: boolean;
  sessionEnded?: boolean;
};

export function decideProxy({ pathname, search, isAuthenticated, sessionEnded = false }: DecideInput): ProxyDecision {
  switch (classifyPath(pathname)) {
    case "bypass":
      return { type: "next" };
    case "guest": {
      if (!isAuthenticated) return { type: "next" };
      const next = new URLSearchParams(search).get("next");
      return { type: "redirect", location: sanitizeNext(next, "/") };
    }
    case "protected-api":
      return isAuthenticated ? { type: "next" } : { type: "unauthorized" };
    case "protected":
      if (isAuthenticated) return { type: "next" };
      return {
        type: "redirect",
        location: sessionEnded ? sessionEndedPath(`${pathname}${search}`) : loginPathFor(`${pathname}${search}`),
      };
  }
}
