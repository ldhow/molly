// Grounding helper: the soft dark pool where a piece meets the substrate.
//
// This started life private to `driftwood.ts`, which is why driftwood was for
// a long time the ONLY piece in the scene that looked like it was standing on
// the sand rather than pasted over it. Occlusion contact is the cheapest
// depth cue there is — much cheaper than the form shading in `ribbon.ts` and
// arguably more important, because without it every plant reads as a sticker
// on the background no matter how well its interior is shaded.
//
// Deliberately drawn with `multiply` rather than a dark fill: the shadow has
// to darken whatever it lands on (sand, a substrate mound, another piece's
// base) instead of painting one flat colour over all of them.
//
// Dependency-free: no React/RN/Skia.

import type { Box, Node } from "@/shared/aquarium/core/ir";

/**
 * A squashed radial darkening centred on the piece's own origin.
 *
 * `radius` is in the piece's local (already-scaled) units — pass something
 * derived from the piece's actual footprint, not a constant, or a small plant
 * gets the same shadow as a boulder.
 *
 * `squash` is the ellipse's y/x ratio. It stays well under 1 because the
 * substrate is being viewed at a shallow angle: a circular pool reads as a
 * disc standing upright, which is worse than no shadow at all.
 */
export function contactShadow(
  radius: number,
  strength: number,
  squash = 0.35,
): { node: Node; box: Box } {
  // The caller MUST union `box` into its bbox. `decor-cache.ts` bakes each
  // piece to `inflateBox(generated.bbox, DECOR_PAD)` with DECOR_PAD = 6, and
  // a pool spreads BELOW the substrate line — where no generator's bbox
  // reaches, since they all bottom out at y = 0. Skip the union and the
  // shadow is silently clipped to a 6px sliver and a hard straight edge,
  // which is exactly what happened on the first attempt at this.
  const box: Box = {
    x: -radius,
    y: -radius * squash,
    width: radius * 2,
    height: radius * squash * 2,
  };
  const node: Node = {
    kind: "circle",
    cx: 0,
    cy: 0,
    r: radius,
    blend: "multiply",
    paint: {
      type: "radial",
      center: { x: 0, y: 0 },
      radius,
      scale: { x: 1, y: squash },
      // A plain linear falloff — matching what driftwood.ts's private copy of
      // this did before it was promoted here, so that migration is a pure
      // refactor with no visual change to driftwood.
      stops: [
        { offset: 0, color: `rgba(0,0,0,${strength})` },
        { offset: 1, color: "rgba(0,0,0,0)" },
      ],
    },
  };
  return { node, box };
}
