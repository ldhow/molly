import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { SessionRow } from "@/db/schema";
import { palette, radius, spacing } from "@/shared/constants/theme";
import { creatureName } from "@/shared/creature/resolve";
import { formatDay, formatMinutes } from "@/shared/lib/dates";

import { CreatureThumb } from "./creature-thumb";

const PREVIEW_W = 128;
const PREVIEW_H = 72;

interface Props {
  row: SessionRow;
  selected?: boolean;
  /** Takes the row rather than being pre-bound, so a caller can pass ONE
   *  stable (`useCallback`'d) function for an entire list instead of a new
   *  closure per row per render — see the `memo` note below for why that
   *  matters. Omit for a non-interactive tile (e.g. the "can't be sold" grid). */
  onPress?: (row: SessionRow) => void;
}

/**
 * Static preview card for a fish grid (Holding Tank, Sell Fish) — see
 * `resolveCreature`'s header for why this can't just call `traitsOfRow`.
 *
 * `memo`'d because its preview is a real Skia `Canvas` (`FishPreview`/
 * `CreaturePreview`), not a cheap `Image` — re-rendering it is real work even
 * when the bake itself hits the LRU cache. Every list this appears in reads
 * from `useSessionsQuery`, and a mutation there only ever changes ONE row's
 * *reference* (see `use-sell-fish-mutation.ts`'s optimistic update); without
 * this `memo`, every OTHER tile in the list would still re-render on that
 * mutation because `renderItem` hands them a freshly-constructed `onPress`
 * closure each pass. This only pays off if the caller's `onPress` is itself
 * stable (`useCallback`) — a fresh closure per render defeats it the same way.
 */
export const FishTile = memo(function FishTile({ row, selected, onPress }: Props) {
  const alive = row.outcome === "completed";
  const name = creatureName(row);
  // Day-level only, so reading the clock here can't make a tile go stale.
  const meta = `${formatDay(row.localDate, Date.now())}, ${formatMinutes(row.plannedMinutes)}`;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        selected && styles.selectedCard,
        pressed && styles.pressed,
      ]}
      onPress={onPress ? () => onPress(row) : undefined}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={`${name}${alive ? "" : ", didn't survive"}, ${meta}`}
      accessibilityState={{ selected: !!selected }}
    >
      <View style={[styles.canvas, !alive && styles.dead]}>
        <CreatureThumb row={row} width={PREVIEW_W} height={PREVIEW_H} />
      </View>
      <Text style={styles.name} numberOfLines={1}>
        {name}
      </Text>
      <Text style={styles.meta} numberOfLines={1}>
        {meta}
      </Text>
      {!alive ? <Text style={styles.status}>Didn&apos;t survive</Text> : null}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: palette.surface,
    borderRadius: radius.md,
    borderCurve: "continuous",
    borderWidth: 2,
    borderColor: "transparent",
    padding: spacing.sm + 4,
    alignItems: "center",
    gap: 2,
  },
  selectedCard: { borderColor: palette.accent },
  pressed: { opacity: 0.7 },
  canvas: { width: PREVIEW_W, height: PREVIEW_H },
  dead: { opacity: 0.4 },
  name: { color: palette.text, fontSize: 16, fontWeight: "600" },
  meta: { color: palette.textDim, fontSize: 13 },
  status: { color: palette.danger, fontSize: 13, fontWeight: "600" },
});
