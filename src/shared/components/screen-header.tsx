import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { fonts, MIN_TAP, palette, spacing } from "@/shared/constants/theme";

import { IconButton } from "./icon-button";

type Props = {
  title: string;
  subtitle?: string;
  /** Pushed screens go back; tab roots don't. */
  canGoBack?: boolean;
  right?: ReactNode;
};

export function ScreenHeader({ title, subtitle, canGoBack, right }: Props) {
  const router = useRouter();
  return (
    <View style={styles.root}>
      <View style={styles.row}>
        {canGoBack ? (
          <IconButton
            icon="back"
            accessibilityLabel="Back"
            onPress={() => router.back()}
            style={styles.back}
          />
        ) : null}
        <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
          {title}
        </Text>
        {right}
      </View>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { paddingTop: spacing.sm, paddingBottom: spacing.md },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: MIN_TAP },
  // The chevron's own padding would otherwise indent it past the screen gutter.
  back: { marginLeft: -spacing.md + 2, marginRight: -spacing.sm },
  title: {
    flex: 1,
    color: palette.text,
    fontFamily: fonts.displayHeavy,
    fontSize: 30,
    lineHeight: 40,
  },
  subtitle: { color: palette.textDim, fontSize: 15, lineHeight: 21 },
});
