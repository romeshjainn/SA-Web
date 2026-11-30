import type { NextConfig } from "next";
import { securityHeaderRules } from "./lib/security/headers";

const isDev = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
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
