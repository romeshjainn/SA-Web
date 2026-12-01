import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";
import { securityHeaderRules } from "./lib/security/headers";

const isDev = process.env.NODE_ENV === "development";

const ownAddresses = Object.values(networkInterfaces()).flatMap((entries) => (entries ?? []).map((entry) => entry.address));

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: { staleTimes: { dynamic: 300, static: 300 } },
  allowedDevOrigins: isDev ? ownAddresses : undefined,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return securityHeaderRules({ supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL, isDev });
  },
};

export default nextConfig;
