import type { ExpoConfig } from "expo/config";

type Variant = "development" | "preview" | "production";

const VARIANT = (process.env.APP_VARIANT as Variant | undefined) ?? "development";

const BASE_BUNDLE_ID = "com.grtechdeveloper.molly";

const VARIANTS: Record<
  Variant,
  {
    name: string;
    bundleId: string;
    scheme: string;
    icon: string;
    adaptiveIconBackgroundColor: string;
    adaptiveIconBackgroundImage: string;
  }
> = {
  development: {
    name: "Molly (Dev)",
    bundleId: `${BASE_BUNDLE_ID}.dev`,
    scheme: "molly-dev",
    icon: "./assets/images/icon-dev.png",
    adaptiveIconBackgroundColor: "#FDECC8",
    adaptiveIconBackgroundImage: "./assets/images/android-icon-background-dev.png",
  },
  preview: {
    name: "Molly (Preview)",
    bundleId: `${BASE_BUNDLE_ID}.preview`,
    scheme: "molly-preview",
    icon: "./assets/images/icon-preview.png",
    adaptiveIconBackgroundColor: "#EDE4FB",
    adaptiveIconBackgroundImage: "./assets/images/android-icon-background-preview.png",
  },
  production: {
    name: "Molly",
    bundleId: BASE_BUNDLE_ID,
    scheme: "molly",
    icon: "./assets/images/icon.png",
    adaptiveIconBackgroundColor: "#E6F4FE",
    adaptiveIconBackgroundImage: "./assets/images/android-icon-background.png",
  },
};

const variant = VARIANTS[VARIANT];

/** Google's public sample app ids: safe to ship in dev and preview builds. */
const TEST_ADMOB_APP_IDS = {
  android: "ca-app-pub-3940256099942544~3347511713",
  ios: "ca-app-pub-3940256099942544~1458002511",
};

/**
 * Production ids come from EAS environment variables, never from the repo.
 * The SDK crashes at launch without an app id, so a production build with none
 * set still gets the sample id, but `extra.ads.<platform>.enabled` turns every ad off: showing
 * test ads to real users is an AdMob policy violation.
 */
const androidAppId = process.env.ADMOB_ANDROID_APP_ID;
const iosAppId = process.env.ADMOB_IOS_APP_ID;
const isProduction = VARIANT === "production";
const adUnits = {
  android: {
    banner: process.env.ADMOB_ANDROID_BANNER_ID,
    interstitial: process.env.ADMOB_ANDROID_INTERSTITIAL_ID,
    rewarded: process.env.ADMOB_ANDROID_REWARDED_ID,
  },
  ios: {
    banner: process.env.ADMOB_IOS_BANNER_ID,
    interstitial: process.env.ADMOB_IOS_INTERSTITIAL_ID,
    rewarded: process.env.ADMOB_IOS_REWARDED_ID,
  },
};

/**
 * Pulled in by libraries, never used here: icon badges (notifications) and
 * shared storage. A focus app asking for them only raises questions.
 */
const UNUSED_PERMISSIONS = [
  "android.permission.READ_EXTERNAL_STORAGE",
  "android.permission.WRITE_EXTERNAL_STORAGE",
  "com.android.launcher.permission.READ_SETTINGS",
  "com.android.launcher.permission.WRITE_SETTINGS",
  "com.android.launcher.permission.INSTALL_SHORTCUT",
  "com.android.launcher.permission.UNINSTALL_SHORTCUT",
  "com.sec.android.provider.badge.permission.READ",
  "com.sec.android.provider.badge.permission.WRITE",
  "com.htc.launcher.permission.READ_SETTINGS",
  "com.htc.launcher.permission.UPDATE_SHORTCUT",
  "com.sonyericsson.home.permission.BROADCAST_BADGE",
  "com.sonymobile.home.permission.PROVIDER_INSERT_BADGE",
  "com.anddoes.launcher.permission.UPDATE_COUNT",
  "com.majeur.launcher.permission.UPDATE_BADGE",
  "com.huawei.android.launcher.permission.CHANGE_BADGE",
  "com.huawei.android.launcher.permission.READ_SETTINGS",
  "com.huawei.android.launcher.permission.WRITE_SETTINGS",
  "android.permission.READ_APP_BADGE",
  "com.oppo.launcher.permission.READ_SETTINGS",
  "com.oppo.launcher.permission.WRITE_SETTINGS",
  "me.everything.badger.permission.BADGE_COUNT_READ",
  "me.everything.badger.permission.BADGE_COUNT_WRITE",
];

/** Ad networks allowed to attribute installs on iOS (from the ads library's setup guide). */
const SK_AD_NETWORK_ITEMS = [
  "cstr6suwn9.skadnetwork",
  "4fzdc2evr5.skadnetwork",
  "2fnua5tdw4.skadnetwork",
  "ydx93a7ass.skadnetwork",
  "p78axxw29g.skadnetwork",
  "v72qych5uu.skadnetwork",
  "ludvb6z3bs.skadnetwork",
  "cp8zw746q7.skadnetwork",
  "3sh42y64q3.skadnetwork",
  "c6k4g5qg8m.skadnetwork",
  "s39g8k73mm.skadnetwork",
  "wg4vff78zm.skadnetwork",
  "3qy4746246.skadnetwork",
  "f38h382jlk.skadnetwork",
  "hs6bdukanm.skadnetwork",
  "mlmmfzh3r3.skadnetwork",
  "v4nxqhlyqp.skadnetwork",
  "wzmmz9fp6w.skadnetwork",
  "su67r6k2v3.skadnetwork",
  "yclnxrl5pm.skadnetwork",
  "t38b2kh725.skadnetwork",
  "7ug5zh24hu.skadnetwork",
  "gta9lk7p23.skadnetwork",
  "vutu7akeur.skadnetwork",
  "y5ghdn5j9k.skadnetwork",
  "v9wttpbfk9.skadnetwork",
  "n38lu8286q.skadnetwork",
  "47vhws6wlr.skadnetwork",
  "kbd757ywx3.skadnetwork",
  "9t245vhmpl.skadnetwork",
  "a2p9lx4jpn.skadnetwork",
  "22mmun2rn5.skadnetwork",
  "44jx6755aq.skadnetwork",
  "k674qkevps.skadnetwork",
  "4468km3ulz.skadnetwork",
  "2u9pt9hc89.skadnetwork",
  "8s468mfl3y.skadnetwork",
  "klf5c3l5u5.skadnetwork",
  "ppxm28t8ap.skadnetwork",
  "kbmxgpxpgc.skadnetwork",
  "uw77j35x4d.skadnetwork",
  "578prtvx9j.skadnetwork",
  "4dzt52r2t5.skadnetwork",
  "tl55sbb4fm.skadnetwork",
  "c3frkrj4fj.skadnetwork",
  "e5fvkxwrpn.skadnetwork",
  "8c4e2ghe7u.skadnetwork",
  "3rd42ekr43.skadnetwork",
  "97r2b46745.skadnetwork",
  "3qcr597p9d.skadnetwork",
];

export default (): ExpoConfig => ({
  name: variant.name,
  slug: "molly",
  version: "1.0.0",
  orientation: "portrait",
  icon: variant.icon,
  scheme: variant.scheme,
  userInterfaceStyle: "dark",
  ios: {
    bundleIdentifier: variant.bundleId,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    adaptiveIcon: {
      backgroundColor: variant.adaptiveIconBackgroundColor,
      foregroundImage: "./assets/images/android-icon-foreground.png",
      backgroundImage: variant.adaptiveIconBackgroundImage,
      monochromeImage: "./assets/images/android-icon-monochrome.png",
    },
    predictiveBackGestureEnabled: false,
    package: variant.bundleId,
    // A timer that rings late is broken: without exact alarms Android may hold
    // "your session is done" back for minutes. SCHEDULE_ covers Android 12.
    permissions: ["android.permission.USE_EXACT_ALARM", "android.permission.SCHEDULE_EXACT_ALARM"],
    // The dev menu draws over the app, so only development keeps the overlay permission.
    blockedPermissions:
      VARIANT === "development"
        ? UNUSED_PERMISSIONS
        : ["android.permission.SYSTEM_ALERT_WINDOW", ...UNUSED_PERMISSIONS],
  },
  web: {
    output: "static",
    favicon: "./assets/images/favicon.png",
  },
  plugins: [
    "expo-router",
    [
      "expo-splash-screen",
      {
        backgroundColor: "#0A2A35",
        image: "./assets/images/splash-icon.png",
        imageWidth: 160,
      },
    ],
    "expo-sqlite",
    [
      "expo-notifications",
      {
        icon: "./assets/images/notification-icon.png",
        color: "#FFC857",
      },
    ],
    [
      "react-native-google-mobile-ads",
      {
        androidAppId: (isProduction && androidAppId) || TEST_ADMOB_APP_IDS.android,
        iosAppId: (isProduction && iosAppId) || TEST_ADMOB_APP_IDS.ios,
        // Nothing is sent to Google until the consent flow has finished.
        delayAppMeasurementInit: true,
        userTrackingUsageDescription:
          "This lets our ad partner show ads that are more relevant to you. Molly works the same either way.",
        skAdNetworkItems: SK_AD_NETWORK_ITEMS,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  extra: {
    router: {},
    eas: {
      projectId: "59a9e055-6244-47cc-9ccd-bea653db67b8",
    },
    appVariant: VARIANT,
    ads: {
      useTestAds: !isProduction,
      android: { enabled: !isProduction || !!androidAppId, ...adUnits.android },
      ios: { enabled: !isProduction || !!iosAppId, ...adUnits.ios },
    },
    privacyPolicyUrl: process.env.PRIVACY_POLICY_URL,
    supportEmail: process.env.SUPPORT_EMAIL,
  },
  owner: "hippy-team",
  runtimeVersion: {
    policy: "appVersion",
  },
  updates: {
    url: "https://u.expo.dev/59a9e055-6244-47cc-9ccd-bea653db67b8",
  },
});
