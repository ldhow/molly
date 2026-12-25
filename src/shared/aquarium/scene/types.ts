// Types for the planted-aquarium composition. A `SceneTheme` is authored
// DATA (see `themes/nature-scape.ts`) — normalized placements a human tuned
// by eye — not something computed from a "good taste" heuristic. `compose.ts`
// turns a theme into placed IR per layer; `gen/*` are the pure, seeded shape
// factories each placement instantiates.
//
// Dependency-free: no React/RN/Skia. Runs under plain Node.

import type { Node } from "@/shared/aquarium/core/ir";

/**
 * Depth bands, farthest to nearest — also the draw order. "far" is backdrop
 * only: no fish band, and never a slot for user-placed decor. The other six
 * are where fish swim and where the Decor Store's items can stand; the
 * authored theme itself only uses far/back/mid/front.
 */
export type SceneLayer = "far" | "back" | "backMid" | "mid" | "frontMid" | "front" | "frontMost";

export type SpeciesId =
  | "driftwood"
  | "anubias"
  | "vallisneria"
  | "stemBush"
  | "seiryuStone"
  | "boulder"
  | "substrateMound"
  | "pebbles"
  | "kelp"
  | "bloom"
  | "cabomba"
  | "sword"
  | "carpet"
  | "rotala"
  | "mossBall"
  | "clayPot"
  | "treasureChest";

/** A point on an already-placed piece of decor that another piece can mount to. */
export interface Anchor {
  x: number;
  y: number;
  /** Outward-facing angle in degrees (0 = +x/right, -90 = up), for natural leaning. */
  angleDeg: number;
}

export interface GeneratedPiece {
  nodes: Node[];
  bbox: { x: number; y: number; width: number; height: number };
  /** Mount points other species can attach to (driftwood exposes these; most don't). */
  anchors: Anchor[];
  /** How far each swaying element sits above its own base — sway amplitude scales with this. */
  swayHeight: number;
}

export interface GeneratorArgs {
  seed: number;
  scale: number;
  /** For species that mount onto another piece (anubias -> driftwood anchor). */
  attachTo?: Anchor;
  /** Horizontal flip of the generated shape — driftwood leans the other way, so a right-side piece can lean inward. Species without a directional lean ignore this. */
  mirror?: boolean;
}

export type Generator = (args: GeneratorArgs) => GeneratedPiece;

/** One item in an authored theme: where, how big, and any attachment. */
export interface Placement {
  species: SpeciesId;
  layer: SceneLayer;
  /** Fraction of canvas width — origin at the substrate line, y measured upward. Normally [0,1]; `scene/backdrop.ts` bleeds slightly past both edges so the parallax drift never exposes a seam. */
  xFraction: number;
  scale: number;
  seed: number;
  /** Index into this placement's own generated anchors that a later placement can reference. */
  attachToId?: string;
  /** This placement's own id, so a later one can `attachToId` it. */
  id?: string;
  /** Which anchor index on the referenced piece to mount at (default 0). */
  anchorIndex?: number;
  /** Horizontal flip — see `GeneratorArgs.mirror`. */
  mirror?: boolean;
  /**
   * Hard ceiling on drawn height, as a fraction of the water column. A piece
   * sized for a tall portrait column becomes a wall in a short landscape one
   * (`sizeFactorFor` clamps to the same floor for both); this caps the few
   * pieces that are deliberately large.
   */
  maxHeightFraction?: number;
}

export interface SwimLane {
  /** Fraction of canvas width, [0,1] — decor placements should mostly clear this band. */
  xFraction: [number, number];
}

export interface SceneTheme {
  name: string;
  placements: Placement[];
  /** Open water the composition deliberately leaves clear for fish to pass through. */
  swimLanes: SwimLane[];
}
