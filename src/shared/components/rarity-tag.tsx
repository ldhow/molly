import { StyleSheet, Text } from "react-native";

import { formatRarity, RARITY_COLORS } from "@/shared/fish/rarity";
import type { Rarity } from "@/shared/fish/types";

export function RarityTag({ rarity }: { rarity: Rarity }) {
  return (
    <Text style={[styles.text, { color: RARITY_COLORS[rarity.tier] }]}>{formatRarity(rarity)}</Text>
  );
}

const styles = StyleSheet.create({ text: { fontSize: 13, fontWeight: "700" } });
