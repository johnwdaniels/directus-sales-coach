/**
 * Human-readable relative time for custom persona `createdAt` (ISO string).
 */
export function formatGeneratedAgo(createdAtIso: string): string {
  const t = new Date(createdAtIso).getTime();
  if (Number.isNaN(t)) {
    return "Generated recently";
  }
  const diffMs = Date.now() - t;
  const sec = Math.floor(diffMs / 1000);
  if (sec < 45) {
    return "Generated just now";
  }
  const min = Math.floor(sec / 60);
  if (min < 60) {
    return `Generated ${min} minute${min === 1 ? "" : "s"} ago`;
  }
  const hr = Math.floor(min / 60);
  if (hr < 48) {
    return `Generated ${hr} hour${hr === 1 ? "" : "s"} ago`;
  }
  const days = Math.floor(hr / 24);
  return `Generated ${days} day${days === 1 ? "" : "s"} ago`;
}

/** Compact relative time for small UI (e.g. recent prospect cards). */
export function formatShortRelative(iso: string): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "—";
  const diffMs = Date.now() - t;
  const sec = Math.floor(diffMs / 1000);
  if (sec < 45) return "just now";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 48) return `${hr}h ago`;
  const days = Math.floor(hr / 24);
  return `${days}d ago`;
}
