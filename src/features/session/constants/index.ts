/**
 * How long the app may stay backgrounded before the fish dies.
 *
 * It was 10s. iOS needs about 10s after the screen locks to tell us it was a
 * lock (see `modules/screen-lock`), so a shorter grace would condemn a fish
 * before we could know its owner had only put the phone down.
 */
export const GRACE_MS = 20_000;

/**
 * Seconds after backgrounding before the "come back" notification fires.
 * Late enough on iOS that a locked phone cancels it first.
 */
export const DYING_NOTIFICATION_DELAY_S = 13;

/** A lock reported slightly before the app-state change still belongs to it. */
export const LOCK_SKEW_MS = 2_000;

export const DURATION_PRESETS_MINUTES = [10, 15, 25, 30, 45, 60, 90, 120];

export const MIN_DURATION_MINUTES = 5;
export const MAX_DURATION_MINUTES = 180;
export const DURATION_STEP_MINUTES = 5;

export const DEFAULT_DURATION_MINUTES = 25;

export const NOTIFICATION_COPY = {
  dyingTitle: (noun: string) => `Your ${noun} is gasping!`,
  dyingBody: "Come back within a few seconds or it won't make it.",
  completedTitle: "Focus complete",
  completedBody: (noun: string) => `Your ${noun} grew up and joined the tank.`,
} as const;
