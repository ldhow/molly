import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { CreaturePreview } from "@/shared/aquarium/render/creature-preview";
import { FishPreview } from "@/shared/aquarium/render/fish-preview";
import { Icon } from "@/shared/components/icon";
import { palette, radius, spacing } from "@/shared/constants/theme";
import { standardVariant } from "@/shared/creature/catalog";
import { standardTraits } from "@/shared/fish/catalog";

import type { Companion } from "../hooks/use-companions";

const ART_W = 84;
const ART_H = 52;

type Props = {
  companion: Companion;
  selected: boolean;
  onSelect: (key: string) => void;
};

export const CompanionTile = memo(function CompanionTile({ companion, selected, onSelect }: Props) {
  const { selection, unlocked, name } = companion;
  return (
    <Pressable
      onPress={() => onSelect(companion.key)}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={unlocked ? name : `Locked. ${companion.unlockHint}`}
      style={({ pressed }) => [styles.tile, selected && styles.selected, pressed && styles.pressed]}
    >
      <View style={styles.art}>
        {selection.speciesId === "molly" ? (
          <FishPreview
            traits={standardTraits(selection.colorId)}
            stage="adult"
            width={ART_W}
            height={ART_H}
            locked={!unlocked}
          />
        ) : unlocked ? (
          <CreaturePreview
            speciesId={selection.speciesId}
            variant={standardVariant(selection.speciesId)}
            width={ART_W}
            height={ART_H}
          />
        ) : (
          <Icon name="lock" color={palette.textFaint} />
        )}
      </View>
      <Text style={[styles.name, selected && styles.nameSelected]} numberOfLines={1}>
        {unlocked ? name : "Locked"}
      </Text>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  tile: {
    width: 104,
    alignItems: "center",
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderCurve: "continuous",
    borderWidth: 2,
    borderColor: "transparent",
    backgroundColor: palette.surface,
  },
  selected: { borderColor: palette.accent, backgroundColor: palette.surfaceAlt },
  pressed: { opacity: 0.7 },
  art: { width: ART_W, height: ART_H, alignItems: "center", justifyContent: "center" },
  name: { color: palette.textDim, fontSize: 13, fontWeight: "600", paddingHorizontal: 4 },
  nameSelected: { color: palette.text },
});
