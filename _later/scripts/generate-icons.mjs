#!/usr/bin/env node
/**
 * Generates the Personal Vault app icon set (Phase 02, requirement A03).
 *
 * The mark is an original keyhole inside a dial ring on an ink tile (direction A "Quiet Ledger":
 * ink #1f1d1a, paper #f6f3ec). SVG sources are written verbatim; PNGs are rasterised with headless
 * Chromium via Playwright at exact pixel sizes; favicon.ico wraps the 32px PNG (PNG-in-ICO).
 *
 * Usage: node scripts/generate-icons.mjs   (re-run after changing the mark; outputs are committed)
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC_ICONS = join(ROOT, "public", "icons");
const APP_DIR = join(ROOT, "src", "app");

const INK = "#1f1d1a";
const PAPER = "#f6f3ec";

/** Keyhole + dial ring, drawn on a 512 grid centred at (256, 256). */
const MARK = [
  `<circle cx="256" cy="256" r="136" fill="none" stroke="${PAPER}" stroke-width="12"/>`,
  `<circle cx="256" cy="232" r="40" fill="${PAPER}"/>`,
  `<path d="M238 252 L274 252 L284 320 Q285 328 277 328 L235 328 Q227 328 228 320 Z" fill="${PAPER}"/>`,
].join("");

/** Small sizes drop the ring (it would blur to 1px) and enlarge the keyhole. */
const MARK_SMALL = [
  `<circle cx="256" cy="210" r="70" fill="${PAPER}"/>`,
  `<path d="M224 250 L288 250 L306 372 Q308 386 294 386 L218 386 Q204 386 206 372 Z" fill="${PAPER}"/>`,
].join("");

const svg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${body}</svg>`;

/** Rounded tile with transparent corners (purpose "any", favicon). */
const ROUNDED = svg(`<rect width="512" height="512" rx="112" fill="${INK}"/>${MARK}`);
const ROUNDED_SMALL = svg(`<rect width="512" height="512" rx="112" fill="${INK}"/>${MARK_SMALL}`);
/**
 * Full-bleed square (maskable, apple-touch). The mark's outer radius is 142px of 512 (~28%),
 * well inside the maskable safe zone (a circle of radius 40%, i.e. the central 80%).
 */
const FULL_BLEED = svg(`<rect width="512" height="512" fill="${INK}"/>${MARK}`);

const RASTERS = [
  { file: join(PUBLIC_ICONS, "icon-192.png"), source: ROUNDED, size: 192 },
  { file: join(PUBLIC_ICONS, "icon-512.png"), source: ROUNDED, size: 512 },
  { file: join(PUBLIC_ICONS, "icon-maskable-512.png"), source: FULL_BLEED, size: 512 },
  { file: join(PUBLIC_ICONS, "apple-touch-icon.png"), source: FULL_BLEED, size: 180 },
  { file: join(APP_DIR, "apple-icon.png"), source: FULL_BLEED, size: 180 },
  { file: join(PUBLIC_ICONS, "favicon-32.png"), source: ROUNDED_SMALL, size: 32 },
];

/** ICO container holding a single PNG image (supported by all current browsers). */
function pngToIco(png, size) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(1, 4); // image count
  const entry = Buffer.alloc(16);
  entry.writeUInt8(size >= 256 ? 0 : size, 0);
  entry.writeUInt8(size >= 256 ? 0 : size, 1);
  entry.writeUInt8(0, 2); // palette
  entry.writeUInt8(0, 3); // reserved
  entry.writeUInt16LE(1, 4); // colour planes
  entry.writeUInt16LE(32, 6); // bits per pixel
  entry.writeUInt32LE(png.length, 8);
  entry.writeUInt32LE(header.length + entry.length, 12);
  return Buffer.concat([header, entry, png]);
}

async function main() {
  await mkdir(PUBLIC_ICONS, { recursive: true });
  await writeFile(join(PUBLIC_ICONS, "icon.svg"), `${ROUNDED}\n`);
  await writeFile(join(PUBLIC_ICONS, "icon-maskable.svg"), `${FULL_BLEED}\n`);
  await writeFile(join(APP_DIR, "icon.svg"), `${ROUNDED}\n`);

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ deviceScaleFactor: 1 });
    for (const { file, source, size } of RASTERS) {
      await page.setViewportSize({ width: size, height: size });
      const sized = source.replace("<svg ", `<svg width="${size}" height="${size}" `);
      await page.setContent(
        `<!doctype html><html><body style="margin:0;background:transparent">${sized}</body></html>`,
      );
      await page.screenshot({
        path: file,
        omitBackground: true,
        clip: { x: 0, y: 0, width: size, height: size },
      });
      console.log(`wrote ${file} (${size}x${size})`);
    }
  } finally {
    await browser.close();
  }

  const favicon = await readFile(join(PUBLIC_ICONS, "favicon-32.png"));
  await writeFile(join(APP_DIR, "favicon.ico"), pngToIco(favicon, 32));
  console.log(`wrote ${join(APP_DIR, "favicon.ico")} (32x32 PNG-in-ICO)`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
