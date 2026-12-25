import { GRACE_MS, LOCK_SKEW_MS } from "../constants";
import type { ActiveSession, ForegroundJudgment } from "../types";

/**
 * Pure, timestamp-based session judgments. JS timers are throttled or
 * suspended in the background, so nothing here relies on intervals having
 * fired — every decision derives from `now` versus stored timestamps.
 */

export function plannedEndOf(session: ActiveSession): number {
  return session.startedAt + session.plannedMinutes * 60_000;
}

export function isFinished(session: ActiveSession, now: number): boolean {
  return now >= plannedEndOf(session);
}

export function progressOf(session: ActiveSession, now: number): number {
  const total = session.plannedMinutes * 60_000;
  return Math.min(1, Math.max(0, (now - session.startedAt) / total));
}

export function secondsLeftOf(session: ActiveSession, now: number): number {
  return Math.max(0, Math.ceil((plannedEndOf(session) - now) / 1000));
}

/**
 * Whether the phone was locked as part of this absence, rather than the user
 * having gone to another app. Putting the phone down is the whole point of a
 * focus session, so a locked phone keeps the fish alive.
 *
 * The lock has to land inside the grace window. Someone who left for another
 * app and locked the phone ten minutes later still left.
 */
export function wasLocked(session: ActiveSession, graceMs: number = GRACE_MS): boolean {
  const { backgroundedAt, lockedAt } = session;
  if (backgroundedAt === null || lockedAt == null) return false;
  return lockedAt >= backgroundedAt - LOCK_SKEW_MS && lockedAt <= backgroundedAt + graceMs;
}

/**
 * The moment the user's absence started counting against the fish. Null means
 * it never did: the phone stayed locked until they came back.
 */
function awaySince(session: ActiveSession, graceMs: number): number | null {
  if (!wasLocked(session, graceMs)) return session.backgroundedAt;
  const { lockedAt, unlockedAt } = session;
  // Unlocked but not back in the app yet: they opened something else.
  return unlockedAt != null && unlockedAt >= lockedAt! ? unlockedAt : null;
}

/**
 * Judge a session when the app returns to the foreground.
 * Order matters:
 *  1. the session ran out before the grace period did → completed
 *  2. away within grace, or locked the whole time → continue
 *  3. away too long → failed
 */
export function judgeForeground(
  session: ActiveSession,
  now: number,
  graceMs: number = GRACE_MS,
): ForegroundJudgment {
  if (session.backgroundedAt === null) {
    return isFinished(session, now)
      ? { kind: "completed" }
      : { kind: "continue", clearBackgrounded: false, closeCall: false };
  }
  const since = awaySince(session, graceMs);
  if (since === null) {
    return isFinished(session, now)
      ? { kind: "completed" }
      : { kind: "continue", clearBackgrounded: true, closeCall: false };
  }
  // The fish would only have died at `since + graceMs`; a session that ended
  // before that had already been won.
  if (isFinished(session, Math.min(now, since + graceMs))) {
    return { kind: "completed" };
  }
  if (now - since <= graceMs) {
    return { kind: "continue", clearBackgrounded: true, closeCall: !wasLocked(session, graceMs) };
  }
  return { kind: "failed" };
}

/**
 * Judge an orphaned snapshot on cold launch (app was killed).
 * With a recorded `backgroundedAt` the normal foreground rules apply; a
 * missing one means the app crashed while foregrounded — be lenient only if
 * the planned time had already elapsed.
 */
export function judgeColdStart(
  session: ActiveSession,
  now: number,
  graceMs: number = GRACE_MS,
): ForegroundJudgment {
  if (session.backgroundedAt !== null) {
    return judgeForeground(session, now, graceMs);
  }
  return isFinished(session, now) ? { kind: "completed" } : { kind: "failed" };
}
