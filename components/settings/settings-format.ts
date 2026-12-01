export function minutesLabel(minutes: number) {
  if (minutes === 0) return "Never";
  return minutes === 60 ? "1 hour" : `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
}

export function graceLabel(seconds: number) {
  if (seconds === 0) return "Immediately";
  if (seconds < 60) return `After ${seconds} seconds`;
  const minutes = seconds / 60;
  return `After ${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
}

const UNITS = ["B", "KB", "MB", "GB", "TB"];

export function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const exponent = Math.min(UNITS.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / 1024 ** exponent;
  const rounded = exponent === 0 ? Math.round(value) : Number(value.toFixed(value >= 100 ? 0 : 1));
  return `${rounded} ${UNITS[exponent]}`;
}

export function usageSegments(used: number, total: number, segments: number) {
  if (used <= 0 || total <= 0) return 0;
  return Math.min(segments, Math.max(1, Math.round((used / total) * segments)));
}

export function percent(done: number, total: number) {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((done / total) * 100)));
}
