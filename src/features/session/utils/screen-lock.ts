import { requireOptionalNativeModule, type NativeModule } from "expo";

type LockEvent = { at: number };

type LockState = {
  /** epoch ms, null if the phone hasn't been locked since watching began */
  lockedAt: number | null;
  /** epoch ms, Android only */
  unlockedAt: number | null;
};

declare class ScreenLockModule extends NativeModule<{
  onLock: (event: LockEvent) => void;
  onUnlock: (event: LockEvent) => void;
}> {
  setWatching(enabled: boolean): void;
  getLockState(): LockState;
}

/**
 * Local native module (`modules/screen-lock`). Null on web and in any build
 * made before it existed; there a lock simply counts as leaving the app.
 */
const native = requireOptionalNativeModule<ScreenLockModule>("ScreenLock");

export function watchScreenLock(enabled: boolean): void {
  native?.setWatching(enabled);
}

export function getLockState(): LockState {
  return native?.getLockState() ?? { lockedAt: null, unlockedAt: null };
}

export function onScreenLock(
  onLock: (at: number) => void,
  onUnlock: (at: number) => void,
): () => void {
  if (!native) return () => {};
  const subscriptions = [
    native.addListener("onLock", ({ at }) => onLock(at)),
    native.addListener("onUnlock", ({ at }) => onUnlock(at)),
  ];
  return () => subscriptions.forEach((subscription) => subscription.remove());
}
