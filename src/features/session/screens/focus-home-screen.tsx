import { Redirect, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { FlatList, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { startAds } from "@/shared/ads/sdk";
import { Button } from "@/shared/components/button";
import { CoinChip } from "@/shared/components/coin-chip";
import { GoalMeter } from "@/shared/components/goal-meter";
import { Icon } from "@/shared/components/icon";
import { IconButton } from "@/shared/components/icon-button";
import { RarityTag } from "@/shared/components/rarity-tag";
import { TankView } from "@/shared/components/tank/tank-view";
import { fonts, palette, radius, spacing } from "@/shared/constants/theme";
import { DEFAULT_COLOR_ID } from "@/shared/fish/catalog";
import { useNow } from "@/shared/hooks/use-now";
import { useSessionsQuery } from "@/shared/hooks/use-sessions-query";
import { toLocalDate } from "@/shared/lib/dates";
import { computeCurrentStreak, minutesOn } from "@/shared/lib/sessions";
import { usePreferencesStore } from "@/shared/store/preferences-store";

import { CompanionTile } from "../components/companion-tile";
import { DurationPicker } from "../components/duration-picker";
import { DEFAULT_DURATION_MINUTES } from "../constants";
import { useCompanions } from "../hooks/use-companions";
import { useStartSession } from "../hooks/use-start-session";
import { previewFish } from "../utils/preview-fish";

export function FocusHomeScreen() {
  const onboarded = usePreferencesStore((s) => s.onboarded);
  if (!onboarded) return <Redirect href="/onboarding" />;
  return <FocusHome />;
}

function FocusHome() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const heroHeight = Math.round(Math.min(340, Math.max(220, height * 0.36)));

  const [minutes, setMinutes] = useState(DEFAULT_DURATION_MINUTES);
  const [selectedKey, setSelectedKey] = useState(`molly:${DEFAULT_COLOR_ID}`);
  const companions = useCompanions();
  const selected = companions.find((c) => c.key === selectedKey) ?? companions[0];

  const { data: rows } = useSessionsQuery();
  const now = useNow(60_000);
  const goal = usePreferencesStore((s) => s.dailyGoalMinutes);
  const streak = useMemo(() => computeCurrentStreak(rows ?? [], now), [rows, now]);
  const today = useMemo(() => minutesOn(rows ?? [], toLocalDate(now)), [rows, now]);
  const startSession = useStartSession();

  // Here rather than at launch: a consent form must never open over a running
  // session, and this screen is never on top of one.
  useEffect(() => {
    void startAds();
  }, []);

  const hero = useMemo(
    () => (selected.unlocked ? [previewFish(selected.selection, selected.key)] : []),
    [selected],
  );
  const tooShort = minutes < selected.minMinutes;

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        bounces={false}
      >
        <View style={{ height: heroHeight }}>
          <TankView
            fish={hero}
            mode="center"
            background="plain"
            style={StyleSheet.absoluteFill as never}
          />
          {!selected.unlocked ? (
            <View style={[styles.lockedHero, { paddingTop: insets.top }]}>
              <Icon name="lock" size={44} color={palette.textDim} />
            </View>
          ) : null}
          <View style={[styles.topBar, { paddingTop: insets.top + spacing.xs }]}>
            <View style={styles.chips}>
              <CoinChip />
              {streak > 0 ? (
                <View style={styles.streak} accessible accessibilityLabel={`${streak} day streak`}>
                  <Icon name="flame" size={18} color={palette.accent} />
                  <Text style={styles.streakText}>{streak}</Text>
                </View>
              ) : null}
            </View>
            <IconButton
              icon="settings"
              filled
              accessibilityLabel="Settings"
              onPress={() => router.push("/settings")}
            />
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.identity}>
            <View style={styles.nameRow}>
              <Text style={styles.name} accessibilityRole="header">
                {selected.unlocked ? selected.name : "Not met yet"}
              </Text>
              <RarityTag rarity={selected.rarity} />
            </View>
            <Text style={styles.description} numberOfLines={2}>
              {selected.unlocked
                ? selected.description
                : `${selected.unlockHint} to meet this one.`}
            </Text>
          </View>

          <FlatList
            horizontal
            data={companions}
            keyExtractor={(c) => c.key}
            showsHorizontalScrollIndicator={false}
            style={styles.bleed}
            contentContainerStyle={styles.companions}
            initialNumToRender={5}
            renderItem={({ item }) => (
              <CompanionTile
                companion={item}
                selected={item.key === selected.key}
                onSelect={setSelectedKey}
              />
            )}
          />

          <DurationPicker minutes={minutes} onChange={setMinutes} minimum={selected.minMinutes} />

          <GoalMeter minutes={today} goal={goal} />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {selected.unlocked && tooShort ? (
          <Button
            variant="secondary"
            label={`Needs ${selected.minMinutes} minutes. Use that`}
            onPress={() => setMinutes(selected.minMinutes)}
          />
        ) : (
          <Button
            label={selected.unlocked ? "Start focusing" : "Locked"}
            icon={selected.unlocked ? undefined : "lock"}
            disabled={!selected.unlocked}
            onPress={() => void startSession(selected.selection, minutes)}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.bg },
  content: { paddingBottom: spacing.md },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.md,
  },
  chips: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  streak: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    height: 36,
    paddingHorizontal: spacing.sm + 4,
    borderRadius: radius.pill,
    backgroundColor: palette.scrim,
  },
  streakText: { color: palette.text, fontFamily: fonts.display, fontSize: 17, lineHeight: 24 },
  lockedHero: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
  },
  body: { paddingHorizontal: spacing.md, paddingTop: spacing.md, gap: spacing.md },
  identity: { gap: 2 },
  nameRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  name: { color: palette.text, fontFamily: fonts.displayHeavy, fontSize: 28, lineHeight: 38 },
  description: { color: palette.textDim, fontSize: 15, lineHeight: 21, minHeight: 42 },
  bleed: { marginHorizontal: -spacing.md },
  companions: { gap: spacing.sm, paddingHorizontal: spacing.md },
  footer: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    backgroundColor: palette.bg,
  },
});
