import { StyleSheet, Text, View } from "react-native";

import { palette, spacing } from "@/shared/constants/theme";

/** The database wouldn't open. System fonts only: ours may not have loaded. */
export function FatalError({ message }: { message: string }) {
  return (
    <View style={styles.root}>
      <Text style={styles.title}>Molly couldn&apos;t open your tank</Text>
      <Text style={styles.body}>
        Close the app and open it again. If that doesn&apos;t help, make sure your phone has some
        free storage.
      </Text>
      <Text style={styles.detail}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.bg,
    justifyContent: "center",
    padding: spacing.xl,
    gap: spacing.md,
  },
  title: { color: palette.text, fontSize: 22, fontWeight: "700" },
  body: { color: palette.textDim, fontSize: 16, lineHeight: 23 },
  detail: { color: palette.textFaint, fontSize: 13 },
});
