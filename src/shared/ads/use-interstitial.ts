import { useEffect, useRef } from "react";
import { useInterstitialAd } from "react-native-google-mobile-ads";

import { useAdsStore } from "./ads-store";
import { unitIdFor } from "./sdk";

/**
 * Loads an interstitial while `enabled` and returns `showThen(next)`: shows it
 * if one is ready and calls `next` once it is gone. With nothing loaded, `next`
 * runs at once, so an ad can never stand between the user and a button.
 */
export function useInterstitial(enabled: boolean, onShown: () => void) {
  const ready = useAdsStore((s) => s.ready);
  const { status, show } = useInterstitialAd({
    adUnitId: unitIdFor("interstitial"),
    autoLoad: ready && enabled,
  });
  const next = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (status !== "closed" && status !== "error") return;
    const run = next.current;
    next.current = null;
    run?.();
  }, [status]);

  return (after: () => void) => {
    if (!enabled || status !== "loaded") {
      after();
      return;
    }
    next.current = after;
    onShown();
    show();
  };
}
