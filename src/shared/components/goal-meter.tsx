import { StyleSheet, Text, View } from "react-native";

import { palette, radius, spacing } from "@/shared/constants/theme";
import { formatMinutes } from "@/shared/lib/dates";

type Props = { minutes: number; goal: number };

/** Today's focus against the daily goal. */
export function GoalMeter({ minutes, goal }: Props) {
  const ratio = Math.min(1, minutes / goal);
  const done = minutes >= goal;
  return (
    <View
      style={styles.root}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Today's goal"
      accessibilityValue={{ min: 0, max: goal, now: Math.min(minutes, goal) }}
    >
      <View style={styles.row}>
        <Text style={styles.label}>{done ? "Today's goal reached" : "Today"}</Text>
        <Text style={styles.value}>
          {formatMinutes(minutes)} of {formatMinutes(goal)}
        </Text>
      </View>
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            { width: `${ratio * 100}%` },
            done && { backgroundColor: palette.success },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.xs + 2 },
  row: { flexDirection: "row", justifyContent: "space-between" },
  label: { color: palette.textDim, fontSize: 14, fontWeight: "600" },
  value: { color: palette.text, fontSize: 14, fontWeight: "600", fontVariant: ["tabular-nums"] },
  track: {
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: palette.surfaceAlt,
    overflow: "hidden",
  },
  fill: { height: "100%", borderRadius: radius.pill, backgroundColor: palette.aqua },
});
