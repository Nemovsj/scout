/** SQLite stores UTC without a zone suffix; parse it as UTC explicitly. */
export function parseSqliteTime(value: string) {
  return new Date(value.includes("T") ? value : `${value.replace(" ", "T")}Z`);
}

export function timeAgo(value: string) {
  const then = parseSqliteTime(value).getTime();
  const seconds = Math.max(1, Math.round((Date.now() - then) / 1000));

  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d`;
  const weeks = Math.round(days / 7);
  if (weeks < 5) return `${weeks}w`;
  return parseSqliteTime(value).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}
