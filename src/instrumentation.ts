// Validate server configuration once at server start (Phase 01 review CR-02): a misconfigured
// production deploy (e.g. PGlite in production, missing DATABASE_URL) fails fast instead of at first request.
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { getServerConfig } = await import("@/core/config/server");
    getServerConfig();
  }
}
