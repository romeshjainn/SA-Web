import type { MetadataRoute } from "next";

/**
 * Web app manifest (requirement A03). Served by Next.js at /manifest.webmanifest and linked from
 * every page automatically. Per-scheme theme colours are set by `viewport.themeColor` in the root
 * layout; the manifest carries the light default. Icons come from `scripts/generate-icons.mjs`.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Personal Vault",
    short_name: "Vault",
    description: "A private, encrypted personal life organiser.",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "any",
    background_color: "#f6f3ec",
    theme_color: "#f6f3ec",
    categories: ["productivity", "finance", "utilities"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
    shortcuts: [
      {
        name: "Add password",
        short_name: "Add password",
        url: "/credentials/new",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Search",
        short_name: "Search",
        url: "/search",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
