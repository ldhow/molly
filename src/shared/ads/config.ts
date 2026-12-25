import Constants from "expo-constants";
import { Platform } from "react-native";

export type AdFormat = "banner" | "interstitial" | "rewarded";

type PlatformAds = { enabled: boolean } & Partial<Record<AdFormat, string>>;
type AdsExtra = { useTestAds: boolean; android: PlatformAds; ios: PlatformAds };

const ads = Constants.expoConfig?.extra?.ads as AdsExtra | undefined;
const platform =
  Platform.OS === "android" ? ads?.android : Platform.OS === "ios" ? ads?.ios : undefined;

export const ADS_ENABLED = platform?.enabled ?? false;
export const USE_TEST_ADS = ads?.useTestAds ?? true;

/** Null means this format isn't set up for this build and must not be shown. */
export function productionUnitId(format: AdFormat): string | null {
  return platform?.[format] || null;
}
