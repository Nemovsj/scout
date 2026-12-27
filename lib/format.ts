const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** Formats an ISO date without pulling in a time-zone boundary. */
export function eventDate(iso: string) {
  const [, month, day] = iso.split("-").map(Number);
  return { month: MONTHS[month - 1] ?? "", day: String(day).padStart(2, "0") };
}

export function longDate(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  return `${MONTHS[month - 1] ?? ""} ${day}, ${year}`;
}
