import { useCallback, useState } from "react";
import {
  Alert,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import type { SessionRow } from "@/db/schema";
import { Button } from "@/shared/components/button";
import { EmptyState } from "@/shared/components/empty-state";
import { FishTile } from "@/shared/components/fish-tile";
import { ScreenContainer } from "@/shared/components/screen-container";
import { ScreenHeader } from "@/shared/components/screen-header";
import { fonts, palette, radius, spacing } from "@/shared/constants/theme";
import { getSpeciesDef } from "@/shared/creature/catalog";
import { speciesOfRow } from "@/shared/creature/resolve";
import { occupiesTankSlot, TANK_CAPACITY, tankSlotsUsed } from "@/shared/lib/tank-membership";

import { useFishCollection } from "../api/use-fish-collection";
import { useSwapTankFishMutation } from "../api/use-swap-tank-fish-mutation";

export function HoldingTankScreen() {
  const { inTank, holding, isLoading } = useFishCollection();
  const swap = useSwapTankFishMutation();
  const [pickingReplacementFor, setPickingReplacementFor] = useState<string | null>(null);
  const { width } = useWindowDimensions();
  const numColumns = width >= 700 ? 4 : 2;

  // Crawlers (snail, shrimp) are free — they never consume a slot, so the
  // tank being "full" only blocks slot-consuming species. See
  // `occupiesTankSlot`.
  const slotsUsed = tankSlotsUsed(inTank);
  const tankFull = slotsUsed >= TANK_CAPACITY;

  // Stable across renders (a `useCallback` per handler, not a closure built
  // fresh inside `renderItem` per row) so every `FishTile` in either grid
  // gets the SAME `onPress` reference — that's what lets `memo(FishTile)`
  // actually skip re-rendering (and re-drawing its Skia preview) for every
  // fish except the one just tapped or swapped. See `FishTile`'s doc.
  const onPressHolding = useCallback(
    (row: SessionRow) => {
      if (pickingReplacementFor) return; // mid-pick — only in-tank tiles are actionable
      if (!tankFull || !occupiesTankSlot(row)) {
        swap.mutate({ addId: row.id });
        return;
      }
      setPickingReplacementFor(row.id);
    },
    [pickingReplacementFor, tankFull, swap],
  );

  const onPressInTank = useCallback(
    (row: SessionRow) => {
      if (pickingReplacementFor) {
        swap.mutate({ addId: pickingReplacementFor, removeId: row.id });
        setPickingReplacementFor(null);
        return;
      }
      const noun = getSpeciesDef(speciesOfRow(row)).copy.noun;
      Alert.alert(
        "Take it out of the tank?",
        `This ${noun} will rest outside the tank. You can bring it back any time.`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Take out",
            onPress: () => swap.mutate({ removeId: row.id }),
          },
        ],
      );
    },
    [pickingReplacementFor, swap],
  );

  if (isLoading) return null;

  return (
    <ScreenContainer>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <ScreenHeader
          title="Manage tank"
          subtitle={`${slotsUsed} of ${TANK_CAPACITY} places taken. Snails and shrimp don't need one.`}
          canGoBack
        />

        {pickingReplacementFor ? (
          <View style={styles.pickBanner}>
            <Text style={styles.pickBannerText}>
              The tank is full. Tap a fish in it to swap places.
            </Text>
            <Button label="Cancel" variant="ghost" onPress={() => setPickingReplacementFor(null)} />
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>In the tank</Text>
        {inTank.length === 0 ? (
          <EmptyState icon="tank" title="Nobody lives here yet" />
        ) : (
          <FlatList
            key={`in-tank-${numColumns}`}
            data={inTank}
            keyExtractor={(row) => row.id}
            numColumns={numColumns}
            columnWrapperStyle={numColumns > 1 ? styles.column : undefined}
            scrollEnabled={false}
            renderItem={({ item }) => <FishTile row={item} onPress={onPressInTank} />}
          />
        )}

        <Text style={styles.sectionTitle}>Resting ({holding.length})</Text>
        {holding.length === 0 ? (
          <EmptyState
            icon="swap"
            title="Nobody is resting"
            caption="Fish that don't fit in the tank wait here. Tap one to move it in."
          />
        ) : (
          <FlatList
            key={`holding-${numColumns}`}
            data={holding}
            keyExtractor={(row) => row.id}
            numColumns={numColumns}
            columnWrapperStyle={numColumns > 1 ? styles.column : undefined}
            scrollEnabled={false}
            renderItem={({ item }) => (
              <FishTile
                row={item}
                selected={item.id === pickingReplacementFor}
                onPress={onPressHolding}
              />
            )}
          />
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: spacing.xl },
  sectionTitle: {
    color: palette.text,
    fontFamily: fonts.display,
    fontSize: 20,
    lineHeight: 28,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  pickBanner: {
    backgroundColor: palette.surfaceAlt,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  pickBannerText: { color: palette.text, fontSize: 16, lineHeight: 22 },
  column: { gap: spacing.sm + 4, marginBottom: spacing.sm + 4 },
});
