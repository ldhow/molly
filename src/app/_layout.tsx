import { Baloo2_600SemiBold } from "@expo-google-fonts/baloo-2/600SemiBold";
import { Baloo2_700Bold } from "@expo-google-fonts/baloo-2/700Bold";
import { Baloo2_800ExtraBold } from "@expo-google-fonts/baloo-2/800ExtraBold";
import { useMigrations } from "drizzle-orm/expo-sqlite/migrator";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";

import { db } from "@/db/client";
import migrations from "@/db/migrations/migrations";
import { SessionRuntime } from "@/features/session";
import { AppProviders } from "@/providers/app-providers";
import { FatalError } from "@/shared/components/fatal-error";
import { palette } from "@/shared/constants/theme";

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { success, error } = useMigrations(db, migrations);
  const [fontsLoaded, fontError] = useFonts({
    Baloo2_600SemiBold,
    Baloo2_700Bold,
    Baloo2_800ExtraBold,
  });
  // A missing font falls back to the system face; it must never block the app.
  const ready = !!error || (success && (fontsLoaded || !!fontError));

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (error) return <FatalError message={error.message} />;
  if (!ready) return null;

  return (
    <AppProviders>
      <SessionRuntime />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: palette.bg },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" options={{ gestureEnabled: false, animation: "fade" }} />
        <Stack.Screen name="session" options={{ gestureEnabled: false, animation: "fade" }} />
      </Stack>
      <StatusBar style="light" />
    </AppProviders>
  );
}
