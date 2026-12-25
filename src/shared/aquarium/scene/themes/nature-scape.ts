// The authored planted-pond composition — tuned by eye, not generated.
//
// - Concave "U": height on both edges, falling to open water in the middle,
//   which is where the fish read.
// - ONE focal point: a leaning driftwood trunk on the left third, dressed
//   with anubias, with stones banked at its foot. Its canopy leans right, so
//   the apex lands near the third line.
// - Deliberate asymmetry: the right side answers with a lower stone group and
//   a red rotala accent, not a mirrored copy.
// - Depth is four planes separated by COLOUR (see `depth.ts`'s `DECOR_HAZE`):
//   far and back pieces are opaque silhouettes sinking into the water colour.
//
// Draw order inside a layer is array order, so the tall things in each layer
// come first and the low things that hide their feet come last.
//
// `compose.ts`'s `sizeFactorFor` clamps to 0.6 on a phone, so every `scale`
// here renders at ~60% of its value — tune against the rendered preview.
// `verify-aquarium.ts` checks the open centre, focal point and asymmetry for
// `mid`/`front`; `far`/`back` sit behind the fish and are exempt.

import type { SceneTheme, SpeciesId } from "../types";

/** Front-layer species low enough to sit under anything the user places. */
const GROUND_COVER: ReadonlySet<SpeciesId> = new Set(["carpet", "pebbles", "stemBush"]);

export const NATURE_SCAPE: SceneTheme = {
  name: "nature-scape",
  swimLanes: [{ xFraction: [0.32, 0.72] }],
  placements: [
    // --- FAR: hazed silhouettes, descending toward the centre ---
    { species: "kelp", layer: "far", xFraction: 0.2, scale: 0.8, seed: 501 },
    { species: "kelp", layer: "far", xFraction: 0.8, scale: 0.88, seed: 503, mirror: true },
    { species: "stemBush", layer: "far", xFraction: 0.45, scale: 2.1, seed: 509 },
    { species: "boulder", layer: "far", xFraction: 0.27, scale: 1.0, seed: 511 },
    { species: "boulder", layer: "far", xFraction: 0.74, scale: 1.15, seed: 515 },
    { species: "boulder", layer: "far", xFraction: 0.56, scale: 0.62, seed: 517 },
    // The bed itself rising behind everything. In `far`, not `back`: dead fish
    // rest on the sand and are drawn between the two, and must stay visible.
    { species: "substrateMound", layer: "far", xFraction: 0.12, scale: 2.0, seed: 101 },
    { species: "substrateMound", layer: "far", xFraction: 0.5, scale: 1.7, seed: 105 },
    { species: "substrateMound", layer: "far", xFraction: 0.88, scale: 2.0, seed: 103 },

    // --- BACK: the edge walls ---
    { species: "kelp", layer: "back", xFraction: 0.05, scale: 1.45, seed: 301, mirror: true },
    { species: "kelp", layer: "back", xFraction: 0.95, scale: 1.25, seed: 305 },
    { species: "vallisneria", layer: "back", xFraction: 0.13, scale: 1.15, seed: 23 },
    { species: "vallisneria", layer: "back", xFraction: 0.9, scale: 1.0, seed: 41 },
    { species: "cabomba", layer: "back", xFraction: 0.36, scale: 0.85, seed: 81 },
    { species: "cabomba", layer: "back", xFraction: 0.68, scale: 0.95, seed: 83 },
    { species: "boulder", layer: "back", xFraction: 0.85, scale: 0.72, seed: 535 },

    // --- MID: focal driftwood + anubias (left), stone group + rotala (right) ---
    { species: "driftwood", layer: "mid", xFraction: 0.222, scale: 1.65, seed: 11, id: "wood1" },
    {
      species: "anubias",
      layer: "mid",
      xFraction: 0.17,
      scale: 0.8,
      seed: 5,
      attachToId: "wood1",
      anchorIndex: 0,
    },
    {
      species: "anubias",
      layer: "mid",
      xFraction: 0.17,
      scale: 0.95,
      seed: 9,
      attachToId: "wood1",
      anchorIndex: 2,
    },
    { species: "rotala", layer: "mid", xFraction: 0.9, scale: 1.7, seed: 83 },
    { species: "seiryuStone", layer: "mid", xFraction: 0.09, scale: 1.15, seed: 5 },
    { species: "seiryuStone", layer: "mid", xFraction: 0.79, scale: 1.2, seed: 11 },

    // --- FRONT: low planting and gravel; nothing tall crosses the lane ---
    { species: "stemBush", layer: "front", xFraction: 0.03, scale: 0.85, seed: 37 },
    { species: "sword", layer: "front", xFraction: 0.37, scale: 0.75, seed: 5 },
    { species: "anubias", layer: "front", xFraction: 0.7, scale: 0.8, seed: 5 },
    { species: "stemBush", layer: "front", xFraction: 0.98, scale: 1.0, seed: 11 },
    { species: "carpet", layer: "front", xFraction: 0.13, scale: 1.1, seed: 83 },
    { species: "carpet", layer: "front", xFraction: 0.27, scale: 1.0, seed: 11 },
    { species: "pebbles", layer: "front", xFraction: 0.5, scale: 0.7, seed: 37 },
    { species: "carpet", layer: "front", xFraction: 0.61, scale: 0.9, seed: 5 },
    { species: "pebbles", layer: "front", xFraction: 0.86, scale: 0.75, seed: 83 },
  ],
};

/**
 * What every tank shows for free: the hazed distance, the edge planting and
 * the low ground cover. The focal pieces (`mid`) are deliberately left out —
 * the middle of the stage belongs to whatever the user buys and places.
 */
export const BASE_SCAPE: SceneTheme = {
  ...NATURE_SCAPE,
  name: "base-scape",
  placements: NATURE_SCAPE.placements.filter(
    (p) => p.layer !== "mid" && (p.layer !== "front" || GROUND_COVER.has(p.species)),
  ),
};
