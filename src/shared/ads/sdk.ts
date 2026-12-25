import {
  getTrackingPermissionsAsync,
  PermissionStatus,
  requestTrackingPermissionsAsync,
} from "expo-tracking-transparency";
import mobileAds, {
  AdsConsent,
  AdsConsentPrivacyOptionsRequirementStatus,
  MaxAdContentRating,
  TestIds,
  type AdsConsentInfo,
} from "react-native-google-mobile-ads";

import { useAdsStore } from "./ads-store";
import { ADS_ENABLED, productionUnitId, USE_TEST_ADS, type AdFormat } from "./config";

const TEST_UNITS: Record<AdFormat, string> = {
  banner: TestIds.BANNER,
  interstitial: TestIds.INTERSTITIAL,
  rewarded: TestIds.REWARDED,
};

export function unitIdFor(format: AdFormat): string | null {
  if (!ADS_ENABLED) return null;
  return USE_TEST_ADS ? TEST_UNITS[format] : productionUnitId(format);
}

function applyConsent(info: AdsConsentInfo) {
  useAdsStore.getState().set({
    privacyOptionsRequired:
      info.privacyOptionsRequirementStatus === AdsConsentPrivacyOptionsRequirementStatus.REQUIRED,
  });
}

let started: Promise<void> | null = null;

/**
 * Consent, then Apple's tracking prompt, then the SDK, in that order: the SDK
 * may contact Google the moment it initializes. Safe to call on every visit to
 * the home screen; only the first call does anything.
 */
export function startAds(): Promise<void> {
  if (!ADS_ENABLED) return Promise.resolve();
  started ??= run().catch(() => {
    // Offline, most likely. Try again next time.
    started = null;
  });
  return started;
}

async function run() {
  let info: AdsConsentInfo;
  try {
    info = await AdsConsent.gatherConsent();
  } catch {
    // The update failed, but an answer from an earlier launch still stands.
    info = await AdsConsent.getConsentInfo();
  }
  applyConsent(info);
  if (!info.canRequestAds) {
    started = null;
    return;
  }

  const tracking = await getTrackingPermissionsAsync();
  if (tracking.status === PermissionStatus.UNDETERMINED) await requestTrackingPermissionsAsync();

  await mobileAds().setRequestConfiguration({ maxAdContentRating: MaxAdContentRating.PG });
  await mobileAds().initialize();
  useAdsStore.getState().set({ ready: true });
}

/** Lets someone change their mind, as GDPR requires. */
export async function showPrivacyOptions(): Promise<void> {
  const info = await AdsConsent.showPrivacyOptionsForm();
  applyConsent(info);
  if (!info.canRequestAds) useAdsStore.getState().set({ ready: false });
}
