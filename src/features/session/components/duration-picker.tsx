import * as Haptics from "expo-haptics";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { fonts, MIN_TAP, palette, radius, spacing } from "@/shared/constants/theme";

import {
  DURATION_PRESETS_MINUTES,
  DURATION_STEP_MINUTES,
  MAX_DURATION_MINUTES,
  MIN_DURATION_MINUTES,
} from "../constants";

type Props = {
  minutes: number;
  onChange: (minutes: number) => void;
  /** The chosen companion can't be raised in less than this. */
  minimum?: number;
};

const PRESETS = __DEV__ ? [1, ...DURATION_PRESETS_MINUTES] : DURATION_PRESETS_MINUTES;

export function DurationPicker({ minutes, onChange, minimum = 0 }: Props) {
  const set = (next: number) => {
    void Haptics.selectionAsync();
    onChange(next);
  };
  const step = (delta: number) => {
    // Snap to the grid first, so 1 (dev) goes to 5 and not 6.
    const snapped = Math.round((minutes + delta) / DURATION_STEP_MINUTES) * DURATION_STEP_MINUTES;
    set(Math.min(MAX_DURATION_MINUTES, Math.max(MIN_DURATION_MINUTES, snapped)));
  };

  return (
    <View style={styles.root}>
      <View
        style={styles.dial}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Session length"
        accessibilityValue={{ text: `${minutes} minutes` }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(event) =>
          step(event.nativeEvent.actionName === "increment" ? 5 : -5)
        }
      >
        <StepButton label="−" onPress={() => step(-5)} disabled={minutes <= MIN_DURATION_MINUTES} />
        <View style={styles.value}>
          <Text style={styles.number}>{minutes}</Text>
          <Text style={styles.unit}>min</Text>
        </View>
        <StepButton label="+" onPress={() => step(5)} disabled={minutes >= MAX_DURATION_MINUTES} />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.bleed}
        contentContainerStyle={styles.presets}
      >
        {PRESETS.map((preset) => {
          const selected = preset === minutes;
          return (
            <Pressable
              key={preset}
              onPress={() => set(preset)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`${preset} minutes`}
              style={[
                styles.chip,
                selected && styles.chipSelected,
                preset < minimum && styles.chipShort,
              ]}
            >
              <Text style={[styles.chipLabel, selected && styles.chipLabelSelected]}>{preset}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

function StepButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      style={({ pressed }) => [
        styles.step,
        pressed && styles.stepPressed,
        disabled && styles.stepDisabled,
      ]}
    >
      <Text style={styles.stepLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.sm },
  dial: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.lg },
  value: { flexDirection: "row", alignItems: "baseline", justifyContent: "center", minWidth: 150 },
  number: {
    color: palette.text,
    fontFamily: fonts.displayHeavy,
    fontSize: 68,
    lineHeight: 84,
    fontVariant: ["tabular-nums"],
  },
  unit: {
    color: palette.textDim,
    fontFamily: fonts.displaySoft,
    fontSize: 20,
    marginLeft: spacing.xs,
  },
  step: {
    width: MIN_TAP,
    height: MIN_TAP,
    borderRadius: radius.pill,
    backgroundColor: palette.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  stepPressed: { opacity: 0.6 },
  stepDisabled: { opacity: 0.35 },
  stepLabel: { color: palette.text, fontSize: 26, lineHeight: 30, fontWeight: "600" },
  bleed: { marginHorizontal: -spacing.md },
  presets: { gap: spacing.sm, paddingHorizontal: spacing.md },
  chip: {
    minWidth: 52,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.sm + 4,
    borderRadius: radius.pill,
    backgroundColor: palette.surface,
  },
  chipSelected: { backgroundColor: palette.text },
  chipShort: { opacity: 0.5 },
  chipLabel: { color: palette.textDim, fontFamily: fonts.display, fontSize: 17, lineHeight: 24 },
  chipLabelSelected: { color: palette.bg },
});
