import "server-only";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const BUNDLED = /\.(?:js|css|woff2)$/;
const BUILD_MANIFEST = /^[^/]+\/_[^/]+\.js$/;
const MAX_ASSET_BYTES = 2 * 1024 * 1024;

export function hashStaticAssets(staticDir: string): Record<string, string> {
  const files = readdirSync(/* turbopackIgnore: true */ staticDir, { recursive: true, encoding: "utf8" })
    .map((file) => file.replaceAll("\\", "/"))
    .filter((file) => BUNDLED.test(file) && !BUILD_MANIFEST.test(file))
    .sort();
  const assets: Record<string, string> = {};
  for (const file of files) {
    const path = join(/* turbopackIgnore: true */ staticDir, file);
    if (statSync(/* turbopackIgnore: true */ path).size > MAX_ASSET_BYTES) continue;
    assets[`/_next/static/${file}`] = createHash("sha256").update(readFileSync(/* turbopackIgnore: true */ path)).digest("hex");
  }
  return assets;
}
