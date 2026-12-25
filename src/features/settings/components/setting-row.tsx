import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Icon, type IconName } from "@/shared/components/icon";
import { palette, radius, spacing } from "@/shared/constants/theme";

type Props = {
  icon: IconName;
  label: string;
  detail?: string;
  /** Without it the row is a plain container, e.g. around a switch. */
  onPress?: () => void;
  danger?: boolean;
  right?: ReactNode;
};

export function SettingRow({ icon, label, detail, onPress, danger, right }: Props) {
  const color = danger ? palette.danger : palette.text;
  const content = (
    <>
      <Icon name={icon} color={danger ? palette.danger : palette.aqua} />
      <View style={styles.text}>
        <Text style={[styles.label, { color }]}>{label}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      {right ?? (onPress ? <Icon name="chevron" size={18} color={palette.textFaint} /> : null)}
    </>
  );
  if (!onPress) return <View style={styles.row}>{content}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={detail}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: 60,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    borderCurve: "continuous",
    backgroundColor: palette.surface,
  },
  pressed: { backgroundColor: palette.surfaceAlt },
  text: { flex: 1, gap: 2 },
  label: { fontSize: 16, fontWeight: "600" },
  detail: { color: palette.textDim, fontSize: 13, lineHeight: 18 },
});
