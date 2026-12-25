import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { AppState } from "react-native";

import { getSpeciesDef } from "@/shared/creature/catalog";

import { useSessionStore } from "../store/session-store";
import type { ForegroundJudgment } from "../types";
import {
  judgeColdStart,
  judgeForeground,
  plannedEndOf,
  secondsLeftOf,
  wasLocked,
} from "../utils/machine";
import {
  cancelAllSessionNotifications,
  ensureAndroidChannel,
  scheduleCompletionNotification,
  scheduleDyingNotification,
} from "../utils/notifications";
import { getLockState, onScreenLock, watchScreenLock } from "../utils/screen-lock";

import { useSettleSession } from "./use-settle-session";

/** Copies whatever the native side saw into the persisted snapshot. */
function syncLockState() {
  const store = useSessionStore.getState();
  const { lockedAt, unlockedAt } = getLockState();
  // Null also means "this process hasn't seen a lock", e.g. after a cold
  // start, so it must never erase one the snapshot already has.
  if (lockedAt !== null && store.active?.lockedAt !== lockedAt) store.markLocked(lockedAt);
  if (unlockedAt !== null) store.markUnlocked(unlockedAt);
}

let notificationQueue: Promise<void> = Promise.resolve();

/**
 * Makes the scheduled notifications match the session as it is right now.
 *
 * Runs strictly one at a time, each run reading the latest state and replacing
 * whatever the last one scheduled. On Android the app-state change and the
 * lock arrive within milliseconds; interleaved, they left a "your fish is
 * gasping" notification waiting on a locked phone.
 */
function syncNotifications() {
  notificationQueue = notificationQueue.then(async () => {
    if (!useSessionStore.getState().active) return;
    await cancelAllSessionNotifications();
    const active = useSessionStore.getState().active;
    if (!active) return;
    const noun = getSpeciesDef(active.speciesId).copy.noun;
    // Away and not locked: the fish is about to die, and promising a
    // completion would be a lie. In every other case it will finish.
    if (active.backgroundedAt !== null && !wasLocked(active)) {
      await scheduleDyingNotification(noun);
    } else {
      await scheduleCompletionNotification(secondsLeftOf(active, Date.now()), noun);
    }
    // Settled while we were scheduling.
    if (!useSessionStore.getState().active) await cancelAllSessionNotifications();
  });
}

/**
 * Session runtime, mounted exactly once from the root layout.
 * Owns everything that must keep working while the user is anywhere in the
 * app (or has just relaunched it): cold-start judgment of an orphaned
 * snapshot, AppState grace-period tracking, and derived completion.
 */
export function useSessionController() {
  const router = useRouter();
  const settle = useSettleSession();
  const settleRef = useRef(settle);
  // Keep the ref fresh without mutating during render. Declared before the
  // effects below so it runs first on mount.
  useEffect(() => {
    settleRef.current = settle;
  }, [settle]);

  const activeId = useSessionStore((s) => s.active?.id);

  // Cold-start judgment of a snapshot that survived an app kill.
  const coldStartDone = useRef(false);
  useEffect(() => {
    if (coldStartDone.current) return;
    coldStartDone.current = true;

    void ensureAndroidChannel();

    const active = useSessionStore.getState().active;
    if (!active) return;

    applyJudgment(judgeColdStart(active, Date.now()), settleRef.current);
    // Whatever the outcome, surface it: either the still-running timer or
    // the result sheet lives on the session screen.
    router.navigate("/session");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The native side only listens while there is a session to protect.
  useEffect(() => {
    watchScreenLock(!!activeId);
    if (!activeId) return;
    const stop = onScreenLock(
      (at) => {
        useSessionStore.getState().markLocked(at);
        syncNotifications();
      },
      (at) => useSessionStore.getState().markUnlocked(at),
    );
    return () => {
      stop();
      watchScreenLock(false);
    };
  }, [activeId]);

  // Grace-period tracking across background/foreground transitions.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      const store = useSessionStore.getState();
      if (!store.active) return;

      if (nextState === "active") {
        syncLockState();
        const active = useSessionStore.getState().active;
        if (active) applyJudgment(judgeForeground(active, Date.now()), settleRef.current);
      } else if (nextState === "background") {
        // iOS also reports 'inactive' for the notification shade, a phone
        // call banner or a permission prompt. None of those is leaving, and
        // actually leaving always goes on to 'background'.
        store.markBackgrounded(Date.now());
        syncLockState();
        syncNotifications();
      }
    });
    return () => subscription.remove();
  }, []);

  // Derived completion while foregrounded: a throttled timer can only delay
  // the check, never miss it, because the judgment reads timestamps. It must
  // not run while away: there the verdict depends on how the user left, and
  // Android keeps timers alive long enough to finish a session they abandoned.
  useEffect(() => {
    if (!activeId) return;
    const id = setInterval(() => {
      const active = useSessionStore.getState().active;
      if (active && active.backgroundedAt === null && Date.now() >= plannedEndOf(active)) {
        settleRef.current("completed", plannedEndOf(active));
      }
    }, 500);
    return () => clearInterval(id);
  }, [activeId]);
}

function applyJudgment(
  judgment: ForegroundJudgment,
  settle: ReturnType<typeof useSettleSession>,
): void {
  const store = useSessionStore.getState();
  const active = store.active;
  if (!active) return;
  const now = Date.now();
  if (judgment.kind === "completed") {
    settle("completed", Math.min(now, plannedEndOf(active)));
  } else if (judgment.kind === "failed") {
    settle("failed", now);
  } else if (judgment.clearBackgrounded) {
    store.clearBackgrounded();
    if (judgment.closeCall) store.setGraceRecovered(true);
    syncNotifications();
  }
}
