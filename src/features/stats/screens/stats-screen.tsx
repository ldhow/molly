import { FlatList, StyleSheet, Text, View } from "react-native";

import type { SessionOutcome } from "@/db/schema";
import { AdBanner } from "@/shared/ads/ad-banner";
import { CreatureThumb } from "@/shared/components/creature-thumb";
import { EmptyState } from "@/shared/components/empty-state";
import { GoalMeter } from "@/shared/components/goal-meter";
import { ScreenContainer } from "@/shared/components/screen-container";
import { ScreenHeader } from "@/shared/components/screen-header";
import { fonts, palette, radius, spacing } from "@/shared/constants/theme";
import { creatureName } from "@/shared/creature/resolve";
import { useNow } from "@/shared/hooks/use-now";
import { formatDay, formatMinutes } from "@/shared/lib/dates";
import { usePreferencesStore } from "@/shared/store/preferences-store";

import { useStats } from "../api/use-stats";
import { StatCard } from "../components/stat-card";
import { WeekBars } from "../components/week-bars";

const OUTCOME_LABEL: Record<SessionOutcome, string> = {
  completed: "Grown",
  failed: "Lost",
  abandoned: "Ended early",
};

const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

export function StatsScreen() {
  const { stats, rows } = useStats();
  const goal = usePreferencesStore((s) => s.dailyGoalMinutes);
  const now = useNow(60_000);

  return (
    <ScreenContainer>
      <FlatList
        data={rows}
        keyExtractor={(row) => row.id}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.header}>
            <ScreenHeader title="Your focus" />
            <GoalMeter minutes={stats.todayMinutes} goal={goal} />
            <WeekBars days={stats.last7} totalMinutes={stats.weekMinutes} />
            <View style={styles.cardRow}>
              <StatCard label="Current streak" value={days(stats.currentStreak)} icon="flame" />
              <StatCard label="Best streak" value={days(stats.bestStreak)} />
            </View>
            <View style={styles.cardRow}>
              <StatCard label="All-time focus" value={formatMinutes(stats.totalCompletedMinutes)} />
              <StatCard label="Sessions" value={String(stats.totalSessions)} />
            </View>
            <Text style={styles.sectionTitle}>History</Text>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="stats"
            title="No sessions yet"
            caption="Each focus session you finish shows up here."
          />
        }
        renderItem={({ item }) => (
          <View style={styles.row} accessible>
            <CreatureThumb row={item} width={64} height={40} />
            <View style={styles.rowBody}>
              <Text style={styles.rowName}>{creatureName(item)}</Text>
              <Text style={styles.rowMeta}>
                {formatDay(item.localDate, now)}, {formatMinutes(item.plannedMinutes)}
              </Text>
            </View>
            <Text
              style={[
                styles.outcome,
                { color: item.outcome === "completed" ? palette.success : palette.danger },
              ]}
            >
              {OUTCOME_LABEL[item.outcome]}
            </Text>
          </View>
        )}
        contentContainerStyle={styles.list}
      />
      <AdBanner />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.md, paddingBottom: spacing.sm },
  cardRow: { flexDirection: "row", gap: spacing.sm + 4 },
  sectionTitle: {
    color: palette.text,
    fontFamily: fonts.display,
    fontSize: 20,
    lineHeight: 28,
    marginTop: spacing.sm,
  },
  list: { paddingBottom: spacing.lg, flexGrow: 1 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 4,
    backgroundColor: palette.surface,
    borderRadius: radius.md,
    borderCurve: "continuous",
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.sm,
    marginBottom: spacing.sm,
  },
  rowBody: { flex: 1 },
  rowName: { color: palette.text, fontSize: 16, fontWeight: "600" },
  rowMeta: { color: palette.textDim, fontSize: 14 },
  outcome: { fontSize: 14, fontWeight: "600" },
});
