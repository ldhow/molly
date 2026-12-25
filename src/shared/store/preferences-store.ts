import { create } from "zustand";
import { persist } from "zustand/middleware";

import { jsonKvStorage } from "./kv-storage";

interface PreferencesStore {
  /** False until the intro has been read once. */
  onboarded: boolean;
  dailyGoalMinutes: number;
  /** Keeps the display on during a session. */
  keepAwake: boolean;
  /** epoch ms of the last full-screen ad, so they stay rare across launches. */
  lastInterstitialAt: number;
  /** epoch ms of the last time we asked for a store rating. */
  lastReviewAskAt: number;

  completeOnboarding: () => void;
  setDailyGoal: (minutes: number) => void;
  setKeepAwake: (value: boolean) => void;
  markInterstitialShown: (now: number) => void;
  markReviewAsked: (now: number) => void;
  reset: () => void;
}

const DEFAULTS = {
  onboarded: false,
  dailyGoalMinutes: 60,
  keepAwake: true,
  lastInterstitialAt: 0,
  lastReviewAskAt: 0,
};

/** Choices, not progress. Anything the user has earned lives in the database. */
export const usePreferencesStore = create<PreferencesStore>()(
  persist(
    (set) => ({
      ...DEFAULTS,
      completeOnboarding: () => set({ onboarded: true }),
      setDailyGoal: (dailyGoalMinutes) => set({ dailyGoalMinutes }),
      setKeepAwake: (keepAwake) => set({ keepAwake }),
      markInterstitialShown: (lastInterstitialAt) => set({ lastInterstitialAt }),
      markReviewAsked: (lastReviewAskAt) => set({ lastReviewAskAt }),
      reset: () => set(DEFAULTS),
    }),
    { name: "preferences", version: 1, storage: jsonKvStorage() },
  ),
);
