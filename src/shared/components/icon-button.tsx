import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";

import { MIN_TAP, palette, radius } from "@/shared/constants/theme";

import { Icon, type IconName } from "./icon";

type Props = {
  icon: IconName;
  /** Required: there is no visible text to fall back on. */
  accessibilityLabel: string;
  onPress: () => void;
  /** `filled` for buttons floating over the tank. */
  filled?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function IconButton({ icon, accessibilityLabel, onPress, filled, disabled, style }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.base,
        filled && styles.filled,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <Icon name={icon} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: MIN_TAP,
    height: MIN_TAP,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  filled: { backgroundColor: palette.scrim },
  pressed: { opacity: 0.6 },
  disabled: { opacity: 0.35 },
});
