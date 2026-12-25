// Turns owned+placed decor into the scene theme `AquariumCanvas` draws on top
// of its base scene. Takes plain `PlacedDecor` objects rather than DB rows so
// it stays runnable from Node tooling.

import type { Placement, SceneTheme } from "@/shared/aquarium";

import { getDecorDef } from "./catalog";
import type { PlacedDecor } from "./types";

export function scapeFromItems(items: readonly PlacedDecor[]): SceneTheme {
  const placements: Placement[] = [];
  for (const item of items) {
    // A retired item id orphans its row rather than crashing the render.
    const def = getDecorDef(item.itemId);
    if (!def) continue;
    placements.push({
      id: item.id,
      species: def.art.species,
      seed: def.art.seed,
      layer: item.layer,
      xFraction: item.xFraction,
      scale: item.scale * def.art.scale,
      mirror: item.mirror,
      maxHeightFraction: def.maxHeightFraction,
    });
  }
  return { name: "user-scape", placements, swimLanes: [] };
}
