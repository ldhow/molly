import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { CreaturePreview } from "@/shared/aquarium/render/creature-preview";
import { FishPreview } from "@/shared/aquarium/render/fish-preview";
import { Icon } from "@/shared/components/icon";
import { RarityTag } from "@/shared/components/rarity-tag";
import { palette, radius, spacing } from "@/shared/constants/theme";
import { standardTraits } from "@/shared/fish/catalog";
import type { ColorId, Rarity } from "@/shared/fish/types";
import type { SpeciesId } from "@/shared/creature/types";

const ART_W = 128;
const ART_H = 76;

export type CardSubject =
  | { kind: "molly"; colorId: ColorId }
  | { kind: "creature"; speciesId: Exclude<SpeciesId, "molly">; variant: string };

type Props = {
  id: string;
  subject: CardSubject;
  name: string;
  rarity: Rarity;
  unlocked: boolean;
  /** What to do to meet it. Only shown while locked. */
  hint: string;
  /**
   * Opens the swim preview. Locked cards stay inert on purpose: the shape and
   * the way it moves are most of what there is to discover.
   */
  onPress: (id: string) => void;
};

/** `memo`'d because every write to the sessions table re-renders this grid. */
export const FishdexCard = memo(function FishdexCard({
  id,
  subject,
  name,
  rarity,
  unlocked,
  hint,
  onPress,
}: Props) {
  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      onPress={() => onPress(id)}
      disabled={!unlocked}
      accessibilityRole={unlocked ? "button" : undefined}
      accessibilityLabel={unlocked ? `${name}. Watch it swim` : `Not met yet. ${hint}`}
    >
      <View style={styles.art}>
        {subject.kind === "molly" ? (
          <FishPreview
            traits={standardTraits(subject.colorId)}
            stage="adult"
            width={ART_W}
            height={ART_H}
            locked={!unlocked}
          />
        ) : unlocked ? (
          <CreaturePreview
            speciesId={subject.speciesId}
            variant={subject.variant}
            width={ART_W}
            height={ART_H}
          />
        ) : (
          <Icon name="lock" size={28} color={palette.textFaint} />
        )}
      </View>
      <Text style={styles.name} numberOfLines={1}>
        {unlocked ? name : "Not met yet"}
      </Text>
      <RarityTag rarity={rarity} />
      {!unlocked ? (
        <Text style={styles.hint} numberOfLines={3}>
          {hint}
        </Text>
      ) : null}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: palette.surface,
    borderRadius: radius.md,
    borderCurve: "continuous",
    padding: spacing.sm + 4,
    alignItems: "center",
    gap: 2,
  },
  pressed: { backgroundColor: palette.surfaceAlt },
  art: { width: ART_W, height: ART_H, alignItems: "center", justifyContent: "center" },
  name: { color: palette.text, fontSize: 16, fontWeight: "600" },
  hint: { color: palette.textDim, fontSize: 13, textAlign: "center", lineHeight: 18 },
});
