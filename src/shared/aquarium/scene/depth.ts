// Atmospheric perspective for the scene's depth bands — the single source of
// truth for "how far away does this layer read", shared by the on-device
// renderer and the Node-side preview/verify tooling.
//
// Distance is carried by COLOUR, never by transparency: real distance pushes
// an object toward the colour of the water in front of it, while fading it
// just shows every outline of whatever stands behind — a tangle of crossing
// lines rather than one rock in front of another.
//
// Dependency-free: no React/RN/Skia, so `scripts/` can import it directly.

import { parseHex } from "@/shared/lib/color";

import type { SceneLayer, SpeciesId } from "./types";

/**
 * A 4x5 colour matrix (Skia's `ColorFilter.MakeMatrix` / `<ColorMatrix>`
 * layout) that lerps every channel toward `hex` by `t`.
 *
 * The last column is an OFFSET in 0-1 units, not 0-255 — passing raw bytes
 * there blows every channel out to white, which is the easy mistake here.
 *
 * Alpha is passed through untouched (the identity row at the bottom): tinting
 * alpha would eat the sprite's own cutout and leave a tinted rectangle.
 */
export function depthTintMatrix(hex: string, t: number): number[] {
  const [r, g, b] = parseHex(hex) ?? [0, 0, 0];
  const k = 1 - t;
  return [
    k,
    0,
    0,
    0,
    (t * r) / 255,
    0,
    k,
    0,
    0,
    (t * g) / 255,
    0,
    0,
    k,
    0,
    (t * b) / 255,
    0,
    0,
    0,
    1,
    0,
  ];
}

/** How far the drawn decor (`scene/gen/*`) is dragged toward the water, by band. */
export const DECOR_HAZE: Record<SceneLayer, number> = {
  far: 0.76,
  back: 0.36,
  backMid: 0.16,
  mid: 0,
  frontMid: 0,
  front: 0,
  frontMost: 0,
};

/** Colour the drawn decor fades toward: the water beside the bed, where nearly all of it stands. */
const DECOR_HAZE_COLOR = "#2a8375";

/**
 * Haze matrix for one drawn piece, or `null` where none is needed. The sand
 * rises take none: they join the substrate, which is not hazed, and a tinted
 * rise shows a colour seam exactly where the two meet.
 */
export function decorTintMatrix(layer: SceneLayer, species: SpeciesId): number[] | null {
  const t = species === "substrateMound" ? 0 : DECOR_HAZE[layer];
  return t > 0 ? depthTintMatrix(DECOR_HAZE_COLOR, t) : null;
}
