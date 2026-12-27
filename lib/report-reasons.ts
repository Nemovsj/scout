/**
 * Report reasons, shared by the API and the client UI.
 *
 * Kept separate from lib/safety.ts so a client component can import the list
 * without dragging the SQLite layer into the browser bundle.
 */
export const REPORT_REASONS = {
  harassment: "Harassment or bullying",
  sexual: "Sexual or inappropriate content",
  spam: "Spam or a scam",
  minor_safety: "Someone is targeting a minor",
  impersonation: "Pretending to be someone else",
  other: "Something else",
} as const;

export type ReportReason = keyof typeof REPORT_REASONS;

export function isReportReason(value: unknown): value is ReportReason {
  return typeof value === "string" && value in REPORT_REASONS;
}
