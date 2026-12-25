import { useKeepAwake } from "expo-keep-awake";
import { Redirect } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { BackHandler, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/shared/components/button";
import { TankView } from "@/shared/components/tank/tank-view";
import { fonts, palette, radius, spacing } from "@/shared/constants/theme";
import { getSpeciesDef } from "@/shared/creature/catalog";
import { stageForProgress } from "@/shared/fish/life-stage";
import { useNow } from "@/shared/hooks/use-now";
import { formatClock } from "@/shared/lib/dates";
import { usePreferencesStore } from "@/shared/store/preferences-store";

import { SessionResultSheet } from "../components/session-result-sheet";
import { useSettleSession } from "../hooks/use-settle-session";
import { useSessionStore } from "../store/session-store";
import type { ActiveSession } from "../types";
import { progressOf, secondsLeftOf } from "../utils/machine";
import { previewFish } from "../utils/preview-fish";

/** Lock tag, so releasing ours cannot release anyone else's keep-awake. */
const KEEP_AWAKE_TAG = "molly-focus-screen";

/** Growth is drawn in steps, so the tank isn't handed a new fish every second. */
const GROWTH_STEPS = 60;

export function SessionScreen() {
  const active = useSessionStore((s) => s.active);
  const result = useSessionStore((s) => s.result);

  if (active) return <ActiveSessionView session={active} />;
  if (result) return <SessionResultSheet result={result} />;
  return <Redirect href="/(tabs)" />;
}

/** The hook has no off switch, so the preference decides whether this mounts. */
function KeepAwake() {
  useKeepAwake(KEEP_AWAKE_TAG, { suppressDeactivateWarnings: true });
  return null;
}

function ActiveSessionView({ session }: { session: ActiveSession }) {
  const insets = useSafeAreaInsets();
  const now = useNow(1000);
  const settle = useSettleSession();
  const keepAwake = usePreferencesStore((s) => s.keepAwake);
  const graceRecovered = useSessionStore((s) => s.graceRecovered);
  const setGraceRecovered = useSessionStore((s) => s.setGraceRecovered);

  useEffect(() => {
    if (!graceRecovered) return;
    const id = setTimeout(() => setGraceRecovered(false), 5000);
    return () => clearTimeout(id);
  }, [graceRecovered, setGraceRecovered]);

  const progress = progressOf(session, now);
  const stage = stageForProgress(progress);
  const { copy } = getSpeciesDef(session.speciesId);
  const growth = 0.45 + (0.55 * Math.round(progress * GROWTH_STEPS)) / GROWTH_STEPS;
  const fish = useMemo(
    () => [previewFish(session, session.id, stage, growth)],
    [session, stage, growth],
  );

  // Asked on this screen rather than in a system alert: an alert would stay up
  // over the result if the session finished while it was open.
  const [confirming, setConfirming] = useState(false);

  // Android's back button would otherwise leave a running session behind.
  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      setConfirming((open) => !open);
      return true;
    });
    return () => subscription.remove();
  }, []);

  return (
    <View style={styles.root}>
      {keepAwake ? <KeepAwake /> : null}
      <TankView
        mode="center"
        background="plain"
        style={StyleSheet.absoluteFill as never}
        fish={fish}
      />
      <View style={styles.scrim} pointerEvents="none" />

      <View style={[styles.top, { paddingTop: insets.top + spacing.xl }]}>
        <Text
          style={styles.clock}
          accessibilityRole="timer"
          accessibilityLabel={`${Math.ceil(secondsLeftOf(session, now) / 60)} minutes left`}
          adjustsFontSizeToFit
          numberOfLines={1}
        >
          {formatClock(secondsLeftOf(session, now))}
        </Text>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${progress * 100}%` }]} />
        </View>
        <Text style={styles.stage}>{copy.lifeStageLabels[stage]}</Text>
      </View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + spacing.md }]}>
        {confirming ? (
          <View style={styles.confirm} accessibilityLiveRegion="polite">
            <Text style={styles.confirmTitle} accessibilityRole="header">
              End this session?
            </Text>
            <Text style={styles.hint}>Your {copy.noun} won&apos;t survive if you stop now.</Text>
            <Button label="Keep focusing" onPress={() => setConfirming(false)} />
            <Button
              label="End session"
              variant="ghost"
              onPress={() => settle("abandoned", Date.now())}
            />
          </View>
        ) : (
          <>
            {graceRecovered ? (
              <View style={styles.banner} accessibilityLiveRegion="polite">
                <Text style={styles.bannerText}>
                  That was close. Your {copy.noun} needs you to stay in Molly.
                </Text>
              </View>
            ) : (
              <Text style={styles.hint}>
                You can lock your phone. Switching to another app is what hurts your {copy.noun}.
              </Text>
            )}
            <Button label="End session" variant="ghost" onPress={() => setConfirming(true)} />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.waterBottom, justifyContent: "space-between" },
  // The water is brightest at the surface, right behind the clock.
  scrim: {
    ...StyleSheet.absoluteFill,
    experimental_backgroundImage:
      "linear-gradient(to bottom, rgba(6, 28, 38, 0.82) 0%, rgba(6, 28, 38, 0.6) 22%, rgba(6, 28, 38, 0) 45%, rgba(6, 28, 38, 0) 70%, rgba(6, 28, 38, 0.6) 100%)",
  },
  top: { alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.xl },
  clock: {
    color: palette.text,
    fontFamily: fonts.displayHeavy,
    fontSize: 84,
    lineHeight: 102,
    fontVariant: ["tabular-nums"],
  },
  track: {
    alignSelf: "stretch",
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: "rgba(246, 241, 227, 0.18)",
    overflow: "hidden",
  },
  fill: { height: "100%", borderRadius: radius.pill, backgroundColor: palette.accent },
  stage: { color: palette.text, fontSize: 17, lineHeight: 22, textAlign: "center" },
  bottom: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  confirm: {
    backgroundColor: palette.bg,
    borderRadius: radius.lg,
    borderCurve: "continuous",
    padding: spacing.md,
    gap: spacing.sm,
  },
  confirmTitle: {
    color: palette.text,
    fontFamily: fonts.displayHeavy,
    fontSize: 24,
    lineHeight: 32,
    textAlign: "center",
  },
  hint: { color: palette.text, fontSize: 15, lineHeight: 21, textAlign: "center" },
  banner: {
    backgroundColor: palette.accent,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
  },
  bannerText: {
    color: palette.onAccent,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
    textAlign: "center",
  },
});
