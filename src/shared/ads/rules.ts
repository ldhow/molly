// When an ad may interrupt. Pure, checked by `scripts/verify-economy.ts`.

/** New players get to like the app before it asks for anything. */
export const INTERSTITIAL_FREE_SESSIONS = 3;
export const INTERSTITIAL_MIN_GAP_MS = 45 * 60_000;

/**
 * Full-screen ads only ever follow a finished session, on the way out of its
 * result. Never after a fish died (that already stings), and never when the
 * user just chose to watch a rewarded ad.
 */
export function shouldShowInterstitial(input: {
  completed: boolean;
  completedSessions: number;
  watchedRewarded: boolean;
  lastShownAt: number;
  now: number;
}): boolean {
  if (!input.completed || input.watchedRewarded) return false;
  if (input.completedSessions <= INTERSTITIAL_FREE_SESSIONS) return false;
  return input.now - input.lastShownAt >= INTERSTITIAL_MIN_GAP_MS;
}
