import pkg from "../../package.json";

export function appVersion(commit: string | undefined = process.env.VERCEL_GIT_COMMIT_SHA): string {
  return commit && /^[0-9a-f]{7,40}$/i.test(commit) ? `${pkg.version}+${commit.slice(0, 7)}` : pkg.version;
}
