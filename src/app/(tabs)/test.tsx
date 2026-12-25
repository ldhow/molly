import { Redirect } from "expo-router";

import { TestScreen } from "@/features/test";

/** Dev tool. In a release build its URL just leads home. */
export default function TestRoute() {
  return __DEV__ ? <TestScreen /> : <Redirect href="/(tabs)" />;
}
