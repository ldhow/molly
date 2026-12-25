import { Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/shared/components/button";
import { ScreenContainer } from "@/shared/components/screen-container";
import { ScreenHeader } from "@/shared/components/screen-header";
import { fonts, palette, spacing } from "@/shared/constants/theme";
import { PRIVACY_POLICY_URL } from "@/shared/lib/app-info";

import { PRIVACY_SECTIONS, PRIVACY_UPDATED } from "../constants/privacy";

export function PrivacyScreen() {
  const insets = useSafeAreaInsets();
  return (
    <ScreenContainer>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}
      >
        <ScreenHeader title="Privacy" subtitle={`Updated ${PRIVACY_UPDATED}`} canGoBack />
        {PRIVACY_SECTIONS.map((section) => (
          <View key={section.title} style={styles.section}>
            <Text style={styles.heading} accessibilityRole="header">
              {section.title}
            </Text>
            <Text style={styles.body}>{section.body}</Text>
          </View>
        ))}
        {PRIVACY_POLICY_URL ? (
          <Button
            variant="secondary"
            label="Open on the web"
            onPress={() => void Linking.openURL(PRIVACY_POLICY_URL!)}
          />
        ) : null}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.xs, marginBottom: spacing.lg },
  heading: { color: palette.text, fontFamily: fonts.display, fontSize: 19, lineHeight: 27 },
  body: { color: palette.textDim, fontSize: 16, lineHeight: 24 },
});
