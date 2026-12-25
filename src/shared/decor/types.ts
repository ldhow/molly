import type { SpeciesId } from "@/shared/aquarium";
import type { Rarity } from "@/shared/lib/roll";

/** Where owned decor may stand, farthest to nearest. "far" is absent on purpose — that band is the backdrop's. */
export type DecorLayer = "back" | "backMid" | "mid" | "frontMid" | "front" | "frontMost";

export interface DecorItemDef {
  /** Persisted in `decor_items.item_id` — stable forever. */
  id: string;
  /** The drawn piece this item is. `scale` is its base size; the user's own scale multiplies it. */
  art: { species: SpeciesId; seed: number; scale: number };
  name: string;
  description: string;
  rarity: Rarity;
  price: number;
  layers: readonly DecorLayer[];
  minScale: number;
  defaultScale: number;
  maxScale: number;
  /** Forwarded to `Placement.maxHeightFraction` — keeps tall pieces from walling off a landscape tank. */
  maxHeightFraction?: number;
  category: "hardscape" | "plant" | "accent";
}

/**
 * A plain, DB-free description of one owned+placed decor item — deliberately
 * not `DecorItemRow` (the drizzle row shape), so `scape.ts` stays importable
 * from Node tooling without pulling in a DB client. `layer`/`xFraction`/
 * `scale`/`sortOrder` are always present here; an unplaced (inventory-only)
 * item simply isn't included in the list passed to `scapeFromItems`.
 */
export interface PlacedDecor {
  id: string;
  itemId: string;
  layer: DecorLayer;
  xFraction: number;
  scale: number;
  mirror: boolean;
  sortOrder: number;
}
