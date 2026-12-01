import { createHash } from "node:crypto";

const origin = new URL(process.argv[2] ?? process.env.OTA_ORIGIN ?? "").origin;
const sha = (process.argv[3] ?? process.env.OTA_EXPECTED_SHA ?? "").slice(0, 7).toLowerCase();
const ATTEMPTS = 20;
const WAIT_MS = 15_000;

async function readManifest() {
  const response = await fetch(`${origin}/ota/manifest.json`, { cache: "no-store", redirect: "error" });
  if (response.status !== 200) throw new Error(`manifest returned ${response.status}`);
  const manifest = await response.json();
  if (sha && manifest.commit !== sha) throw new Error(`manifest is for ${manifest.commit || "an untracked commit"}, expected ${sha}`);
  return manifest;
}

async function waitForManifest() {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await readManifest();
    } catch (error) {
      if (attempt === ATTEMPTS || !sha) throw error;
      console.log(`${error.message}; retrying`);
      await new Promise((resolve) => setTimeout(resolve, WAIT_MS));
    }
  }
}

const manifest = await waitForManifest();
if (sha && manifest.channel !== "production") throw new Error(`unexpected channel ${manifest.channel}`);

const entries = Object.entries(manifest.assets);
if (entries.length === 0) throw new Error("manifest has no assets");
for (const [path, hash] of entries) {
  const response = await fetch(origin + path, { redirect: "error" });
  if (response.status !== 200) throw new Error(`${path} returned ${response.status}`);
  const actual = createHash("sha256").update(Buffer.from(await response.arrayBuffer())).digest("hex");
  if (actual !== hash) throw new Error(`${path} does not match its published hash`);
}

const login = await fetch(`${origin}/login`, { redirect: "error" });
if (login.status !== 200) throw new Error(`/login returned ${login.status}`);
if (login.headers.get("x-vault-build") !== manifest.id) throw new Error("pages and manifest come from different builds");

console.log(`OTA bundle ${manifest.id} (${manifest.channel}) verified: ${entries.length} assets, built ${manifest.builtAt}`);
