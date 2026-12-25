import { useRouter } from "expo-router";
import * as StoreReview from "expo-store-review";
import { useCallback, useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { RewardedCoinsButton } from "@/shared/ads/rewarded-coins-button";
import { shouldShowInterstitial } from "@/shared/ads/rules";
import { useInterstitial } from "@/shared/ads/use-interstitial";
import { Button } from "@/shared/components/button";
import { Icon } from "@/shared/components/icon";
import { TankView } from "@/shared/components/tank/tank-view";
import { fonts, palette, radius, spacing } from "@/shared/constants/theme";
import { getSpeciesDef, SPECIES_DEFS } from "@/shared/creature/catalog";
import { focusCoins, sessionAdCoins, sessionAdGrant } from "@/shared/economy/grants";
import { BODY_DEFS, DORSAL_DEFS, getColorDef, TAIL_DEFS } from "@/shared/fish/catalog";
import { formatRarity, RARITY_COLORS } from "@/shared/fish/rarity";
import type { Rarity } from "@/shared/fish/types";
import { useSessionsQuery } from "@/shared/hooks/use-sessions-query";
import { formatMinutes } from "@/shared/lib/dates";
import { seedFromString } from "@/shared/lib/seed";
import { completedOf } from "@/shared/lib/sessions";
import type { AnyTankFish } from "@/shared/lib/tank-fish";
import { usePreferencesStore } from "@/shared/store/preferences-store";

import { useSessionStore } from "../store/session-store";
import type { SessionResult } from "../types";
import { shouldAskForReview } from "../utils/review";

interface RevealItem {
  label: string;
  rarity: Rarity;
}

/** Non-standard rolled traits worth announcing on the reveal (molly: body/tail/dorsal; a creature: its variant, if better than the common one). */
function revealItems(result: SessionResult): RevealItem[] {
  if (result.speciesId === "molly") {
    const items: RevealItem[] = [];
    const body = BODY_DEFS.find((d) => d.id === result.traits.body);
    const tail = TAIL_DEFS.find((d) => d.id === result.traits.tail);
    const dorsal = DORSAL_DEFS.find((d) => d.id === result.traits.dorsal);
    if (body && body.id !== "standard")
      items.push({ label: `${body.name} body`, rarity: body.rarity });
    if (tail && tail.id !== "round") items.push({ label: tail.name, rarity: tail.rarity });
    if (dorsal && dorsal.id !== "standard")
      items.push({ label: dorsal.name, rarity: dorsal.rarity });
    return items;
  }
  const def = SPECIES_DEFS[result.speciesId];
  const variant = def.variants.find((v) => v.id === result.variant);
  if (!variant || variant.rarity.tier === "common") return [];
  return [{ label: `${variant.name} ${def.name}`, rarity: variant.rarity }];
}

function resultFish(result: SessionResult): AnyTankFish {
  const common = {
    key: "result",
    stage: "adult" as const,
    status: result.outcome === "completed" ? ("alive" as const) : ("dead" as const),
    seed: seedFromString(result.sessionId),
  };
  return result.speciesId === "molly"
    ? { ...common, speciesId: "molly", traits: result.traits, scale: 1 }
    : {
        ...common,
        speciesId: result.speciesId,
        variant: result.variant,
        scale: getSpeciesDef(result.speciesId).sizeRatio,
      };
}

export function SessionResultSheet({ result }: { result: SessionResult }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const acknowledgeResult = useSessionStore((s) => s.acknowledgeResult);
  const { data: rows } = useSessionsQuery();
  const completedSessions = useMemo(() => completedOf(rows ?? []).length, [rows]);
  const lastInterstitialAt = usePreferencesStore((s) => s.lastInterstitialAt);
  const markInterstitialShown = usePreferencesStore((s) => s.markInterstitialShown);
  const [watchedRewarded, setWatchedRewarded] = useState(false);

  const completed = result.outcome === "completed";
  const speciesDef = getSpeciesDef(result.speciesId);
  const { copy } = speciesDef;
  const name =
    result.speciesId === "molly"
      ? getColorDef(result.colorId).name
      : (speciesDef.variants.find((v) => v.id === result.variant)?.name ?? speciesDef.name);
  const reveals = completed ? revealItems(result) : [];
  const fish = useMemo(() => [resultFish(result)], [result]);

  const showInterstitialThen = useInterstitial(
    shouldShowInterstitial({
      completed,
      completedSessions,
      watchedRewarded,
      lastShownAt: lastInterstitialAt,
      now: result.endedAt,
    }),
    () => markInterstitialShown(Date.now()),
  );

  const buildGrant = useCallback(
    () => sessionAdGrant(result.sessionId, result.plannedMinutes, Date.now()),
    [result.sessionId, result.plannedMinutes],
  );
  const onEarned = useCallback(() => setWatchedRewarded(true), []);

  const leave = (href: "/(tabs)/tank" | "/(tabs)") => {
    showInterstitialThen(() => {
      acknowledgeResult();
      router.replace(href);
      if (completed) void maybeAskForReview(completedSessions);
    });
  };

  return (
    <View style={styles.root}>
      <View style={styles.water}>
        <TankView mode="center" style={StyleSheet.absoluteFill as never} fish={fish} />
      </View>
      <View style={styles.sheet}>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.md }]}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <Text style={styles.title} accessibilityRole="header">
            {result.outcome === "abandoned"
              ? "Session ended early"
              : `Your ${copy.noun} ${completed ? copy.grownVerb : copy.diedVerb}`}
          </Text>
          <Text style={styles.body}>
            {completed
              ? `${formatMinutes(result.plannedMinutes)} of focus raised a ${name} ${copy.noun}. It lives in your collection now.`
              : result.outcome === "failed"
                ? `You were in another app too long and your ${copy.noun} couldn't hold on. It will rest in the tank for a day.`
                : `This ${copy.noun} didn't get the time it needed. It will rest in the tank for a day.`}
          </Text>

          {reveals.map((item) => (
            <View key={item.label} style={styles.reveal}>
              <Icon name="star" size={18} color={RARITY_COLORS[item.rarity.tier]} />
              <Text style={styles.revealName}>{item.label}</Text>
              <Text style={[styles.revealRarity, { color: RARITY_COLORS[item.rarity.tier] }]}>
                {formatRarity(item.rarity)}
              </Text>
            </View>
          ))}

          {completed ? (
            <View style={styles.coins} accessible>
              <Icon name="coin" size={26} />
              <Text style={styles.coinsText}>
                +
                {focusCoins(result.plannedMinutes) +
                  (watchedRewarded ? sessionAdCoins(result.plannedMinutes) : 0)}
              </Text>
            </View>
          ) : null}

          <View style={styles.buttons}>
            <Button
              label={completed ? "See your tank" : "Try again"}
              onPress={() => leave(completed ? "/(tabs)/tank" : "/(tabs)")}
            />
            {completed && !watchedRewarded ? (
              <RewardedCoinsButton
                amount={sessionAdCoins(result.plannedMinutes)}
                buildGrant={buildGrant}
                onEarned={onEarned}
              />
            ) : null}
            {completed ? (
              <Button label="Focus again" variant="ghost" onPress={() => leave("/(tabs)")} />
            ) : null}
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

/** The OS decides whether the prompt really appears; we only pick the moment. */
async function maybeAskForReview(completedSessions: number) {
  const { lastReviewAskAt, markReviewAsked } = usePreferencesStore.getState();
  const now = Date.now();
  if (!shouldAskForReview({ completedSessions, lastAskedAt: lastReviewAskAt, now })) return;
  try {
    if (!(await StoreReview.hasAction())) return;
    markReviewAsked(now);
    await StoreReview.requestReview();
  } catch {
    // Not worth telling anyone about.
  }
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.waterBottom },
  // The sheet overlaps the water by its corner radius, so no seam shows.
  water: { flex: 1, marginBottom: -radius.lg },
  sheet: {
    maxHeight: "65%",
    backgroundColor: palette.bg,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderCurve: "continuous",
  },
  content: { padding: spacing.lg, gap: spacing.md },
  title: { color: palette.text, fontFamily: fonts.displayHeavy, fontSize: 28, lineHeight: 36 },
  body: { color: palette.textDim, fontSize: 16, lineHeight: 23 },
  reveal: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: palette.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 48,
  },
  revealName: { flex: 1, color: palette.text, fontSize: 16, fontWeight: "600" },
  revealRarity: { fontSize: 14, fontWeight: "700" },
  coins: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  coinsText: { color: palette.accent, fontFamily: fonts.display, fontSize: 26, lineHeight: 34 },
  buttons: { gap: spacing.sm },
});
