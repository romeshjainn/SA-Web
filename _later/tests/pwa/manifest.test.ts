import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import manifest from "@/app/manifest";

const ROOT = join(__dirname, "..", "..");
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** Reads width/height from the IHDR chunk (always the first chunk, at byte 8). */
function pngSize(file: string): { width: number; height: number } {
  const bytes = readFileSync(file);
  expect(bytes.subarray(0, 8).equals(PNG_SIGNATURE)).toBe(true);
  expect(bytes.toString("ascii", 12, 16)).toBe("IHDR");
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

function publicPath(src: string): string {
  return join(ROOT, "public", ...src.split("/").filter(Boolean));
}

describe("web app manifest", () => {
  const m = manifest();

  it("has the installability fields", () => {
    expect(m).toMatchObject({
      id: "/",
      name: "Personal Vault",
      short_name: "Vault",
      start_url: "/?source=pwa",
      scope: "/",
      display: "standalone",
      display_override: ["standalone", "minimal-ui"],
      orientation: "any",
      background_color: "#f6f3ec",
      theme_color: "#f6f3ec",
      categories: ["productivity", "finance", "utilities"],
    });
    expect(m.description).toBeTruthy();
  });

  it("declares 192/512 any, 512 maskable and SVG icons", () => {
    const icons = m.icons ?? [];
    const has = (sizes: string, purpose: string, type: string) =>
      icons.some((i) => i.sizes === sizes && i.purpose === purpose && i.type === type);
    expect(has("192x192", "any", "image/png")).toBe(true);
    expect(has("512x512", "any", "image/png")).toBe(true);
    expect(has("512x512", "maskable", "image/png")).toBe(true);
    expect(has("any", "any", "image/svg+xml")).toBe(true);
  });

  it("every PNG icon exists on disk with matching IHDR dimensions", () => {
    const icons = [...(m.icons ?? []), ...(m.shortcuts ?? []).flatMap((s) => s.icons ?? [])];
    for (const icon of icons) {
      const file = publicPath(icon.src);
      expect(existsSync(file)).toBe(true);
      if (icon.type !== "image/png") continue;
      const [w, h] = (icon.sizes ?? "").split("x").map(Number);
      expect(pngSize(file)).toEqual({ width: w, height: h });
    }
  });

  it("app-level icons have the expected sizes", () => {
    expect(pngSize(publicPath("/icons/apple-touch-icon.png"))).toEqual({ width: 180, height: 180 });
    expect(pngSize(publicPath("/icons/favicon-32.png"))).toEqual({ width: 32, height: 32 });
    expect(pngSize(join(ROOT, "src", "app", "apple-icon.png"))).toEqual({ width: 180, height: 180 });
    const ico = readFileSync(join(ROOT, "src", "app", "favicon.ico"));
    expect(ico.readUInt16LE(2)).toBe(1); // ICO type
    expect(ico.subarray(22, 30).equals(PNG_SIGNATURE)).toBe(true);
  });

  it("has quick-action shortcuts", () => {
    expect((m.shortcuts ?? []).map((s) => [s.name, s.url])).toEqual([
      ["Add password", "/credentials/new"],
      ["Scan document", "/scan/document"],
      ["Search", "/search"],
    ]);
  });
});

describe("service worker source", () => {
  const sw = readFileSync(join(ROOT, "public", "sw.js"), "utf8");

  it("never intercepts /api/* and guards no-store", () => {
    expect(sw).toMatch(/isApiPath\(url\)\) return;/);
    expect(sw).toMatch(/no-store/);
  });

  it("skips waiting only on an explicit page message", () => {
    expect(sw.match(/skipWaiting\(\)/g)).toHaveLength(1);
    expect(sw).toMatch(/type === "SKIP_WAITING"\) self\.skipWaiting\(\)/);
    expect(sw).toMatch(/clients\.claim\(\)/);
  });
});
