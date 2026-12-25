import Constants from "expo-constants";

const extra = (Constants.expoConfig?.extra ?? {}) as {
  privacyPolicyUrl?: string;
  supportEmail?: string;
};

/** Set per build through EAS environment variables; see `app.config.ts`. */
export const PRIVACY_POLICY_URL = extra.privacyPolicyUrl ?? null;
export const SUPPORT_EMAIL = extra.supportEmail ?? null;
export const APP_VERSION = Constants.expoConfig?.version ?? "";
