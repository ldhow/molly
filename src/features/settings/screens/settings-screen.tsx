import { useRouter } from "expo-router";
import { Alert, Linking, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAdsStore } from "@/shared/ads/ads-store";
import { showPrivacyOptions } from "@/shared/ads/sdk";
import { GoalOptions } from "@/shared/components/goal-options";
import { ScreenContainer } from "@/shared/components/screen-container";
import { ScreenHeader } from "@/shared/components/screen-header";
import { fonts, palette, spacing } from "@/shared/constants/theme";
import { APP_VERSION, SUPPORT_EMAIL } from "@/shared/lib/app-info";
import { usePreferencesStore } from "@/shared/store/preferences-store";
import { useToastStore } from "@/shared/store/toast-store";

import { useDeleteAllDataMutation } from "../api/use-delete-all-data-mutation";
import { SettingRow } from "../components/setting-row";

export function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const keepAwake = usePreferencesStore((s) => s.keepAwake);
  const setKeepAwake = usePreferencesStore((s) => s.setKeepAwake);
  const privacyOptionsRequired = useAdsStore((s) => s.privacyOptionsRequired);
  const toast = useToastStore((s) => s.show);
  const deleteAll = useDeleteAllDataMutation();

  const confirmDelete = () => {
    Alert.alert(
      "Delete all data?",
      "Every fish, all your coins, decor and focus history will be gone. This can't be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete everything",
          style: "destructive",
          onPress: () =>
            deleteAll.mutate(undefined, { onSuccess: () => router.replace("/onboarding") }),
        },
      ],
    );
  };

  return (
    <ScreenContainer>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}
      >
        <ScreenHeader title="Settings" canGoBack />

        <View style={styles.section}>
          <Text style={styles.heading}>Daily goal</Text>
          <GoalOptions />
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>Sessions</Text>
          <SettingRow
            icon="focus"
            label="Keep the screen on"
            detail="Watch your fish grow. Uses more battery."
            right={
              <Switch
                value={keepAwake}
                onValueChange={setKeepAwake}
                accessibilityLabel="Keep the screen on during sessions"
                trackColor={{ true: palette.accentDark, false: palette.surfaceAlt }}
                thumbColor={keepAwake ? palette.accent : palette.textDim}
              />
            }
          />
          <SettingRow
            icon="bell"
            label="Notifications"
            detail="Tells you when a session is done or a fish needs you."
            onPress={() => void Linking.openSettings()}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>Privacy</Text>
          <SettingRow
            icon="shield"
            label="Privacy policy"
            onPress={() => router.push("/privacy")}
          />
          {privacyOptionsRequired ? (
            <SettingRow
              icon="settings"
              label="Ad choices"
              detail="Change what you agreed to."
              onPress={() =>
                showPrivacyOptions().catch(() => toast("Couldn't open ad choices. Are you online?"))
              }
            />
          ) : null}
          <SettingRow icon="trash" label="Delete all data" danger onPress={confirmDelete} />
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>About</Text>
          <SettingRow icon="info" label="How it works" onPress={() => router.push("/onboarding")} />
          {SUPPORT_EMAIL ? (
            <SettingRow
              icon="mail"
              label="Contact us"
              detail={SUPPORT_EMAIL}
              onPress={() =>
                Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=Molly ${APP_VERSION}`).catch(() =>
                  toast("No mail app found."),
                )
              }
            />
          ) : null}
        </View>
        <Text style={styles.version}>Molly {APP_VERSION}</Text>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm, marginBottom: spacing.lg },
  heading: { color: palette.text, fontFamily: fonts.display, fontSize: 18, lineHeight: 26 },
  version: { color: palette.textFaint, fontSize: 13, textAlign: "center" },
});
