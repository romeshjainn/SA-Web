import pkg from "../package.json";
import type { AppInfo } from "@/lib/types";

const commit = process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA;

export const appInfo: AppInfo = {
  name: "Vault",
  version: pkg.version,
  build: commit && /^[0-9a-f]{7,40}$/i.test(commit) ? commit.slice(0, 7) : "Local build",
  releasedOn: "—",
  credits: [
    { name: "Next.js", role: "Framework" },
    { name: "Supabase", role: "Sync & storage" },
    { name: "shadcn/ui", role: "Components" },
    { name: "Lucide", role: "Icons" },
    { name: "Geist", role: "Typeface" },
  ],
};
