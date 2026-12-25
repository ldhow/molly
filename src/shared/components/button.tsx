import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";

import { fonts, MIN_TAP, palette, radius, spacing } from "@/shared/constants/theme";

import { Icon, type IconName } from "./icon";

type Variant = "primary" | "secondary" | "ghost" | "danger";

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: IconName;
  disabled?: boolean;
  /** Read out instead of `label` when the label alone is ambiguous. */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

const LEDGE = 4;

/** Filled buttons sit on a darker ledge and sink onto it when pressed. */
export function Button({
  label,
  onPress,
  variant = "primary",
  icon,
  disabled,
  accessibilityLabel,
  style,
}: Props) {
  const colors = COLORS[variant];
  const raised = variant !== "ghost";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: colors.fill,
          borderColor: colors.ledge,
          borderBottomWidth: raised ? (pressed ? 0 : LEDGE) : 0,
          marginTop: raised && pressed ? LEDGE : 0,
        },
        !raised && pressed && styles.ghostPressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <View style={styles.row}>
        {icon ? <Icon name={icon} size={20} color={colors.text} /> : null}
        <Text style={[styles.label, { color: colors.text }]} numberOfLines={1} adjustsFontSizeToFit>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const COLORS: Record<Variant, { fill: string; ledge: string; text: string }> = {
  primary: { fill: palette.accent, ledge: palette.accentDark, text: palette.onAccent },
  secondary: { fill: palette.surfaceAlt, ledge: "#0c2a35", text: palette.text },
  ghost: { fill: "transparent", ledge: "transparent", text: palette.textDim },
  danger: { fill: palette.danger, ledge: palette.dangerDark, text: palette.onDanger },
};

const styles = StyleSheet.create({
  base: {
    minHeight: MIN_TAP + LEDGE,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderCurve: "continuous",
  },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  ghostPressed: { opacity: 0.6 },
  disabled: { opacity: 0.45 },
  label: { fontFamily: fonts.display, fontSize: 18, lineHeight: 26 },
});
