import { create } from "zustand";

interface AdsStore {
  /** Consent is settled, the SDK is running, and ads may be requested. */
  ready: boolean;
  /** This user's region requires a way to change their ad choices later. */
  privacyOptionsRequired: boolean;
  set: (state: { ready?: boolean; privacyOptionsRequired?: boolean }) => void;
}

export const useAdsStore = create<AdsStore>()((set) => ({
  ready: false,
  privacyOptionsRequired: false,
  set: (state) => set(state),
}));
