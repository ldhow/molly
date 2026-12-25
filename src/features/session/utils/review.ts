/** Long enough in to have an opinion, and well apart from each other. */
const REVIEW_AFTER_SESSIONS = [5, 25, 75];
const REVIEW_MIN_GAP_MS = 60 * 24 * 60 * 60_000;

export function shouldAskForReview(input: {
  completedSessions: number;
  lastAskedAt: number;
  now: number;
}): boolean {
  return (
    REVIEW_AFTER_SESSIONS.includes(input.completedSessions) &&
    input.now - input.lastAskedAt >= REVIEW_MIN_GAP_MS
  );
}
