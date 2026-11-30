import { describe, expect, it } from "vitest";
import { approxLocationFrom, requestContextFrom } from "@/lib/auth/request-context";

const headers = (values: Record<string, string>) => new Headers(values);

describe("approxLocationFrom", () => {
  it("builds an approximate location from Vercel geo headers", () => {
    expect(
      approxLocationFrom(headers({ "x-vercel-ip-city": "S%C3%A3o%20Paulo", "x-vercel-ip-country-region": "sp", "x-vercel-ip-country": "BR" })),
    ).toBe("São Paulo, SP, BR");
    expect(approxLocationFrom(headers({ "x-vercel-ip-country": "IN" }))).toBe("IN");
  });

  it("never fabricates a location", () => {
    expect(approxLocationFrom(headers({}))).toBeNull();
    expect(approxLocationFrom(headers({ "x-vercel-ip-city": "Mumbai" }))).toBeNull();
    expect(approxLocationFrom(headers({ "cf-ipcountry": "XX" }))).toBeNull();
    expect(approxLocationFrom(headers({ "x-vercel-ip-country": "India" }))).toBeNull();
  });

  it("drops unsafe or malformed city values but keeps the country", () => {
    expect(approxLocationFrom(headers({ "x-vercel-ip-city": "%E0%A4%A", "x-vercel-ip-country": "IN" }))).toBe("IN");
    expect(approxLocationFrom(headers({ "x-vercel-ip-city": "%3Cscript%3E", "x-vercel-ip-country": "IN" }))).toBe("IN");
    expect(approxLocationFrom(headers({ "x-vercel-ip-city": "a".repeat(60), "x-vercel-ip-country": "IN" }))).toBe("IN");
  });

  it("falls back to the Cloudflare country header", () => {
    expect(approxLocationFrom(headers({ "cf-ipcountry": "de" }))).toBe("DE");
  });
});

describe("requestContextFrom", () => {
  it("reports a coarse device and no raw user agent", () => {
    const context = requestContextFrom(
      headers({ "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Version/18.1 Mobile/15E148 Safari/604.1" }),
    );
    expect(context).toEqual({ device: "Safari on iOS", approxLocation: null });
  });
});
