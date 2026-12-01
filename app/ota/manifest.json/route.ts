import { join } from "node:path";
import { hashStaticAssets } from "@/lib/ota/build-manifest";
import { runningBuild, runningChannel } from "@/lib/ota/build-info";

export async function GET() {
  if (!runningBuild) return Response.json({ error: "unavailable" }, { status: 404 });
  return Response.json({
    schema: 1,
    ...runningBuild,
    channel: runningChannel,
    minNativeApi: Number(process.env.VAULT_MIN_NATIVE_API),
    assets: hashStaticAssets(join(/* turbopackIgnore: true */ process.cwd(), ".next", "static")),
  });
}
