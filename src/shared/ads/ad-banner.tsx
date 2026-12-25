import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BannerAd, BannerAdSize } from "react-native-google-mobile-ads";

import { spacing } from "@/shared/constants/theme";

import { useAdsStore } from "./ads-store";
import { unitIdFor } from "./sdk";

/**
 * One small banner under a screen's content. Takes no space until an ad has
 * actually arrived, so there is never an empty box where one failed to load.
 *
 * `aboveHomeBar` keeps it clear of the system's swipe area on screens without
 * a tab bar: an ad under a system gesture collects accidental taps.
 */
export function AdBanner({ aboveHomeBar = false }: { aboveHomeBar?: boolean }) {
  const insets = useSafeAreaInsets();
  const ready = useAdsStore((s) => s.ready);
  const [loaded, setLoaded] = useState(false);
  const unitId = unitIdFor("banner");
  if (!ready || !unitId) return null;
  return (
    <View
      style={[
        styles.slot,
        aboveHomeBar && { paddingBottom: insets.bottom + spacing.sm },
        !loaded && styles.hidden,
      ]}
    >
      <BannerAd
        unitId={unitId}
        size={BannerAdSize.BANNER}
        onAdLoaded={() => setLoaded(true)}
        onAdFailedToLoad={() => setLoaded(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { alignItems: "center", paddingVertical: spacing.sm },
  hidden: { height: 0, paddingVertical: 0, paddingBottom: 0, overflow: "hidden" },
});
