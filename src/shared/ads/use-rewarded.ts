import { useRewardedAd } from "react-native-google-mobile-ads";

import { useAdsStore } from "./ads-store";
import { unitIdFor } from "./sdk";

/** Loads one rewarded ad while `enabled`. `earned` turns true once it has been watched. */
export function useRewarded(enabled: boolean) {
  const ready = useAdsStore((s) => s.ready);
  const { status, show, load, earnedReward } = useRewardedAd({
    adUnitId: unitIdFor("rewarded"),
    autoLoad: ready && enabled,
  });
  return { status, show, load, earned: earnedReward };
}
