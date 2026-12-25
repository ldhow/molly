import { Pressable, StyleSheet, Text, View } from "react-native";

import { fonts, palette, radius, spacing } from "@/shared/constants/theme";
import { formatMinutes } from "@/shared/lib/dates";
import { usePreferencesStore } from "@/shared/store/preferences-store";

const GOALS = [30, 60, 90, 120, 180];

export function GoalOptions() {
  const goal = usePreferencesStore((s) => s.dailyGoalMinutes);
  const setGoal = usePreferencesStore((s) => s.setDailyGoal);
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Daily goal">
      {GOALS.map((minutes) => {
        const checked = minutes === goal;
        return (
          <Pressable
            key={minutes}
            onPress={() => setGoal(minutes)}
            accessibilityRole="radio"
            accessibilityState={{ checked }}
            style={[styles.option, checked && styles.checked]}
          >
            <Text style={[styles.label, checked && styles.labelChecked]} numberOfLines={1}>
              {formatMinutes(minutes)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing.xs + 2 },
  option: {
    flex: 1,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: palette.surfaceAlt,
  },
  checked: { backgroundColor: palette.text },
  label: { color: palette.textDim, fontFamily: fonts.display, fontSize: 15, lineHeight: 22 },
  labelChecked: { color: palette.bg },
});
