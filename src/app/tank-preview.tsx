import { Redirect } from "expo-router";

import { TankPreviewScreen } from "@/features/tank";

/** Dev tool. In a release build its URL just leads home. */
export default function TankPreviewRoute() {
  return __DEV__ ? <TankPreviewScreen /> : <Redirect href="/(tabs)" />;
}
