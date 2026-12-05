import type { NextConfig } from "next";

// ADR-0002: cacheComponents/partialPrefetching are off. Every HTML response carries a
// per-request CSP nonce (src/proxy.ts), which requires dynamic rendering anyway.
const nextConfig: NextConfig = {
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  reactStrictMode: true,
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  // Static assets bypass src/proxy.ts; give them the non-CSP baseline (Phase 01 review).
  async headers() {
    const base = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
      { key: "Referrer-Policy", value: "no-referrer" },
      ...(process.env.NODE_ENV === "production"
        ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]
        : []),
    ];
    return [
      { source: "/_next/static/:path*", headers: base },
      { source: "/favicon.ico", headers: base },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
