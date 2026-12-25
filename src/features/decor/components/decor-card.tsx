import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/shared/components/button";
import { DecorPreview } from "@/shared/components/decor-preview";
import { RarityTag } from "@/shared/components/rarity-tag";
import { fonts, palette, radius, spacing } from "@/shared/constants/theme";
import type { DecorItemDef } from "@/shared/decor/types";

interface Props {
  def: DecorItemDef;
  owned: number;
  affordable: boolean;
  onBuy: () => void;
  buying: boolean;
}

const THUMB_SIZE = 104;

export function DecorCard({ def, owned, affordable, onBuy, buying }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.thumb}>
        <DecorPreview def={def} size={THUMB_SIZE} />
      </View>
      {owned > 0 ? (
        <View style={styles.owned}>
          <Text style={styles.ownedText}>You have {owned}</Text>
        </View>
      ) : null}
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>
          {def.name}
        </Text>
        <RarityTag rarity={def.rarity} />
        <Text style={styles.description} numberOfLines={3}>
          {def.description}
        </Text>
      </View>
      <Button
        icon="coin"
        label={String(def.price)}
        variant={affordable ? "primary" : "secondary"}
        accessibilityLabel={`Buy ${def.name} for ${def.price} coins`}
        onPress={onBuy}
        disabled={!affordable || buying}
        style={styles.buy}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: palette.surface,
    borderRadius: radius.md,
    borderCurve: "continuous",
    padding: spacing.sm + 4,
    gap: spacing.sm,
  },
  thumb: { height: THUMB_SIZE, alignItems: "center" },
  owned: {
    position: "absolute",
    top: spacing.sm,
    right: spacing.sm,
    backgroundColor: palette.surfaceAlt,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  ownedText: { color: palette.text, fontSize: 12, fontWeight: "600" },
  text: { flex: 1, gap: 2 },
  name: { color: palette.text, fontFamily: fonts.display, fontSize: 17, lineHeight: 24 },
  description: { color: palette.textDim, fontSize: 13, lineHeight: 18 },
  buy: { paddingHorizontal: spacing.sm },
});
