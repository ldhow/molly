import { StyleSheet, Text, View } from "react-native";

import { fonts, palette, radius, spacing } from "@/shared/constants/theme";
import { formatMinutes } from "@/shared/lib/dates";

import type { DayBar } from "../utils/stats";

const BAR_MAX_HEIGHT = 96;

type Props = { days: DayBar[]; totalMinutes: number };

export function WeekBars({ days, totalMinutes }: Props) {
  const max = Math.max(30, ...days.map((d) => d.minutes));
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Text style={styles.title}>Last 7 days</Text>
        <Text style={styles.total}>{formatMinutes(totalMinutes)}</Text>
      </View>
      <View style={styles.row}>
        {days.map((day, index) => {
          const isToday = index === days.length - 1;
          return (
            <View
              key={day.date}
              style={styles.slot}
              accessible
              accessibilityLabel={`${day.date}: ${formatMinutes(day.minutes)}`}
            >
              <Text style={styles.minutes} numberOfLines={1}>
                {day.minutes > 0 ? day.minutes : ""}
              </Text>
              <View
                style={[
                  styles.bar,
                  { height: Math.max(4, (day.minutes / max) * BAR_MAX_HEIGHT) },
                  isToday && styles.today,
                  day.minutes === 0 && styles.zero,
                ]}
              />
              <Text style={[styles.day, isToday && styles.todayLabel]}>{day.label}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.surface,
    borderRadius: radius.md,
    borderCurve: "continuous",
    padding: spacing.md,
    gap: spacing.sm,
  },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  title: { color: palette.textDim, fontSize: 15, fontWeight: "600" },
  total: { color: palette.text, fontFamily: fonts.display, fontSize: 20, lineHeight: 28 },
  row: { flexDirection: "row", alignItems: "flex-end" },
  slot: { alignItems: "center", gap: 6, flex: 1 },
  minutes: { color: palette.textDim, fontSize: 12, fontVariant: ["tabular-nums"] },
  bar: { width: 22, borderRadius: 7, backgroundColor: palette.aqua, opacity: 0.6 },
  today: { opacity: 1 },
  zero: { backgroundColor: palette.surfaceAlt, opacity: 1 },
  day: { color: palette.textDim, fontSize: 13 },
  todayLabel: { color: palette.text, fontWeight: "700" },
});
