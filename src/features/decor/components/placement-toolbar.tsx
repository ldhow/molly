import { Pressable, StyleSheet, Text, View } from "react-native";

import { Icon, type IconName } from "@/shared/components/icon";
import { IconButton } from "@/shared/components/icon-button";
import { fonts, palette, radius, spacing } from "@/shared/constants/theme";
import type { DecorItemDef, DecorLayer } from "@/shared/decor/types";

import { MAX_X_FRACTION, MIN_X_FRACTION, POSITION_STEP, SCALE_STEP } from "../constants";

export interface PlacementState {
  layer: DecorLayer;
  xFraction: number;
  scale: number;
  mirror: boolean;
  sortOrder: number;
}

interface Props {
  def: DecorItemDef;
  state: PlacementState;
  onChange: (next: PlacementState) => void;
  onPutAway: () => void;
  /** What reselling this item pays out — always less than what it cost, see
   *  `shared/decor/pricing.ts`. */
  resalePrice: number;
  onResell: () => void;
}

const LAYER_LABEL: Record<DecorLayer, string> = {
  back: "1 of 6",
  backMid: "2 of 6",
  mid: "3 of 6",
  frontMid: "4 of 6",
  front: "5 of 6",
  frontMost: "6 of 6",
};

/** Canonical depth order, farthest to nearest — matches `SceneLayer`'s draw
 *  order in `aquarium-canvas.tsx`. Used to step to the next/previous tier a
 *  given item is actually allowed to sit in (`def.layers`), not just the
 *  next tier in the full 6-tier list — most items don't allow all 6. */
const LAYER_ORDER: readonly DecorLayer[] = [
  "back",
  "backMid",
  "mid",
  "frontMid",
  "front",
  "frontMost",
];

function stepLayer(current: DecorLayer, allowed: readonly DecorLayer[], delta: number): DecorLayer {
  const ordered = LAYER_ORDER.filter((layer) => allowed.includes(layer));
  if (ordered.length === 0) return current;
  const index = ordered.indexOf(current);
  const next = ordered[(index + delta + ordered.length) % ordered.length];
  return next ?? ordered[0];
}

/** Controls for the currently selected decor item — this IS the "place" in
 *  the Decor Store loop: layer, position, size, flip, draw order, and
 *  putting the item back in the bag. Every control commits immediately
 *  (the mutations are optimistic), so the tank updates as you tap. */
export function PlacementToolbar({
  def,
  state,
  onChange,
  onPutAway,
  resalePrice,
  onResell,
}: Props) {
  const move = (delta: number) =>
    onChange({
      ...state,
      xFraction: Math.min(MAX_X_FRACTION, Math.max(MIN_X_FRACTION, state.xFraction + delta)),
    });
  const rescale = (delta: number) =>
    onChange({
      ...state,
      scale: Math.min(def.maxScale, Math.max(def.minScale, state.scale + delta)),
    });
  const reorder = (delta: number) => onChange({ ...state, sortOrder: state.sortOrder + delta });

  return (
    <View style={styles.card}>
      <Text style={styles.name}>{def.name}</Text>
      <View style={styles.steppers}>
        {def.layers.length > 1 ? (
          <Stepper
            label="Depth"
            value={LAYER_LABEL[state.layer]}
            hints={["Move farther away", "Move closer"]}
            onStep={(d) => onChange({ ...state, layer: stepLayer(state.layer, def.layers, d) })}
          />
        ) : null}
        <Stepper
          label="Position"
          value={`${Math.round(state.xFraction * 100)}%`}
          hints={["Move left", "Move right"]}
          onStep={(d) => move(d * POSITION_STEP)}
        />
        <Stepper
          label="Size"
          value={`${Math.round((state.scale / def.defaultScale) * 100)}%`}
          hints={["Make smaller", "Make bigger"]}
          onStep={(d) => rescale(d * SCALE_STEP)}
        />
      </View>
      <View style={styles.row}>
        <Chip
          label="Flip"
          selected={state.mirror}
          onPress={() => onChange({ ...state, mirror: !state.mirror })}
        />
        <Chip label="Behind" onPress={() => reorder(-1)} />
        <Chip label="In front" onPress={() => reorder(1)} />
      </View>
      <View style={styles.row}>
        <Chip label="Put away" onPress={onPutAway} />
        <Chip label={`Sell for ${resalePrice}`} icon="coin" onPress={onResell} />
      </View>
    </View>
  );
}

function Stepper({
  label,
  value,
  hints,
  onStep,
}: {
  label: string;
  value: string;
  hints: [string, string];
  onStep: (direction: -1 | 1) => void;
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <IconButton icon="back" accessibilityLabel={hints[0]} onPress={() => onStep(-1)} />
      <Text style={styles.value}>{value}</Text>
      <IconButton icon="chevron" accessibilityLabel={hints[1]} onPress={() => onStep(1)} />
    </View>
  );
}

function Chip({
  label,
  icon,
  selected,
  onPress,
}: {
  label: string;
  icon?: IconName;
  selected?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.chipSelected,
        pressed && styles.pressed,
      ]}
    >
      {icon ? <Icon name={icon} size={18} /> : null}
      <Text style={[styles.chipText, selected && styles.chipTextSelected]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.surface,
    borderRadius: radius.lg,
    borderCurve: "continuous",
    padding: spacing.md,
    gap: spacing.sm,
  },
  name: { color: palette.text, fontFamily: fonts.display, fontSize: 18, lineHeight: 26 },
  steppers: { marginVertical: -spacing.xs },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  label: { flex: 1, color: palette.textDim, fontSize: 15 },
  value: {
    color: palette.text,
    fontSize: 15,
    fontWeight: "600",
    width: 64,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
  chip: {
    flex: 1,
    flexDirection: "row",
    gap: 6,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    backgroundColor: palette.surfaceAlt,
  },
  chipSelected: { backgroundColor: palette.text },
  chipText: { color: palette.text, fontSize: 14, fontWeight: "600" },
  chipTextSelected: { color: palette.bg },
  pressed: { opacity: 0.6 },
});
