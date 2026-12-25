import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/shared/components/button";
import { GoalOptions } from "@/shared/components/goal-options";
import { TankView } from "@/shared/components/tank/tank-view";
import { fonts, palette, radius, spacing } from "@/shared/constants/theme";
import { standardTraits } from "@/shared/fish/catalog";
import type { LifeStage } from "@/shared/fish/types";
import type { AnyTankFish } from "@/shared/lib/tank-fish";
import { usePreferencesStore } from "@/shared/store/preferences-store";

/** The same fish grows up as the pages turn, which is the whole pitch. */
const PAGES: { title: string; body: string; stage: LifeStage; scale: number }[] = [
  {
    title: "Your focus raises a fish",
    body: "Pick a length of time and put your phone aside. While you work, a molly grows from egg to adult.",
    stage: "fry",
    scale: 0.55,
  },
  {
    title: "Lock it, don't leave",
    body: "Locking your screen is fine. Switch to another app for more than 20 seconds and the fish won't make it.",
    stage: "juvenile",
    scale: 0.8,
  },
  {
    title: "How much focus is a good day?",
    body: "Every fish you raise joins your tank. Pick a daily goal; you can change it later in Settings.",
    stage: "adult",
    scale: 1,
  },
];

export function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const complete = usePreferencesStore((s) => s.completeOnboarding);
  const [index, setIndex] = useState(0);
  const page = PAGES[index];
  const last = index === PAGES.length - 1;

  const fish = useMemo<AnyTankFish[]>(
    () => [
      {
        key: "onboarding",
        speciesId: "molly",
        traits: standardTraits("gold"),
        stage: page.stage,
        status: "alive",
        scale: page.scale,
        seed: 0.42,
      },
    ],
    [page],
  );

  const next = () => {
    if (!last) {
      setIndex(index + 1);
      return;
    }
    complete();
    router.replace("/(tabs)");
  };

  return (
    <View style={styles.root}>
      <View style={styles.water}>
        <TankView
          fish={fish}
          mode="center"
          background="plain"
          style={StyleSheet.absoluteFill as never}
        />
      </View>
      <View style={[styles.panel, { paddingBottom: insets.bottom + spacing.md }]}>
        <Animated.View key={index} entering={FadeIn.duration(220)} style={styles.copy}>
          <Text style={styles.title} accessibilityRole="header">
            {page.title}
          </Text>
          <Text style={styles.body}>{page.body}</Text>
          {last ? <GoalOptions /> : null}
        </Animated.View>
        <View
          style={styles.dots}
          accessible
          accessibilityLabel={`Page ${index + 1} of ${PAGES.length}`}
        >
          {PAGES.map((p, i) => (
            <View key={p.title} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
        <Button label={last ? "Start my tank" : "Next"} onPress={next} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.bg },
  water: { flex: 1 },
  panel: { padding: spacing.lg, gap: spacing.lg },
  copy: { gap: spacing.sm + 4, minHeight: 212 },
  title: { color: palette.text, fontFamily: fonts.displayHeavy, fontSize: 32, lineHeight: 40 },
  body: { color: palette.textDim, fontSize: 17, lineHeight: 25 },
  dots: { flexDirection: "row", gap: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: radius.pill, backgroundColor: palette.surfaceAlt },
  dotActive: { width: 24, backgroundColor: palette.accent },
});
