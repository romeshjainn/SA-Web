function toTime(value: string | null | undefined): number | null {
  if (!value) return null;
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : time;
}

export function resolveConflict(
  localClientUpdatedAt: string | null | undefined,
  serverClientUpdatedAt: string | null | undefined,
): "local" | "server" {
  const local = toTime(localClientUpdatedAt);
  const server = toTime(serverClientUpdatedAt);
  if (local === null) return "server";
  if (server === null) return "local";
  return local > server ? "local" : "server";
}
