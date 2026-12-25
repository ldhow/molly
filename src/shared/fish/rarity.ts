import type { Rarity, RarityTier } from "./types";

export const RARITY_COLORS: Record<RarityTier, string> = {
  common: "#b9c6c9",
  uncommon: "#7fdca4",
  rare: "#7ccbff",
  epic: "#c8a8ff",
  legendary: "#ffc857",
};

export const RARITY_LABELS: Record<RarityTier, string> = {
  common: "Common",
  uncommon: "Uncommon",
  rare: "Rare",
  epic: "Epic",
  legendary: "Legendary",
};

/** "Epic ★★★", "Rare ★", "Common"… */
export function formatRarity(rarity: Rarity): string {
  const stars = rarity.stars ? ` ${"★".repeat(rarity.stars)}` : "";
  return `${RARITY_LABELS[rarity.tier]}${stars}`;
}
