// One broad leaf, drawn the way every broad-leaved species in the scene
// draws it (anubias, sword, the stem plants): a pointed blade split down its
// midrib into a lit half and a shaded half, closed with a keyline.
//
// The half-and-half split is the whole trick. A leaf folds slightly along its
// midrib, so one side faces the light and the other doesn't — two flat tones
// say "folded surface" at sizes where a gradient says nothing at all.
//
// Authored pointing straight up (-y) from its own base at the origin; place
// it with a group transform (see `core/ir.ts`'s `GroupTransform`).
//
// Dependency-free: no React/RN/Skia.

import type { Node } from "@/shared/aquarium/core/ir";

import { glow, ink, keyline, LINE, shade, solid } from "./style";

const F = (n: number) => n.toFixed(2);

export interface LeafSpec {
  len: number;
  /** Full width at the broadest point. */
  width: number;
  /** Sideways drift of the tip as a fraction of `len` — positive curls right. */
  bend: number;
  color: string;
  /** Which half catches the light, in the leaf's OWN space. Callers rotate the scene light into leaf space to decide (see `ribbon.ts`'s `lightInLocalSpace`). */
  litLeft: boolean;
  /** Pairs of side veins; 0 for a leaf too small to carry any. */
  veins?: number;
  /** Keyline weight; defaults to the scene's. Small leaves want a thinner one. */
  line?: number;
}

export function leafNodes({
  len,
  width,
  bend,
  color,
  litLeft,
  veins = 0,
  line = LINE,
}: LeafSpec): Node[] {
  const hw = width * 0.66;
  const tipX = bend * len;
  // Where the midrib bows — two-thirds of the tip's drift by half height, so
  // the curl reads as one continuous arc rather than a kink at the tip.
  const midX = tipX * 0.35;
  const midY = -len * 0.55;

  const left = `C ${F(-hw * 1.05)} ${F(-len * 0.1)} ${F(-hw * 0.9 + tipX * 0.6)} ${F(-len * 0.74)} ${F(tipX)} ${F(-len)}`;
  const rightBack = `C ${F(hw * 0.9 + tipX * 0.6)} ${F(-len * 0.74)} ${F(hw * 1.05)} ${F(-len * 0.1)} 0 0`;
  const outline = `M 0 0 ${left} ${rightBack} Z`;
  const midrib = `M 0 0 Q ${F(midX)} ${F(midY)} ${F(tipX)} ${F(-len)}`;
  const litHalf = litLeft
    ? `M 0 0 ${left} Q ${F(midX)} ${F(midY)} 0 0 Z`
    : `M ${F(tipX)} ${F(-len)} ${rightBack} Q ${F(midX)} ${F(midY)} ${F(tipX)} ${F(-len)} Z`;

  const nodes: Node[] = [
    { kind: "path", d: outline, paint: solid(shade(color, 0.2)) },
    { kind: "path", d: litHalf, paint: solid(glow(color, 0.14)) },
  ];

  for (let k = 1; k <= veins; k++) {
    const t = k / (veins + 1.4);
    const u = 1 - t;
    // Point on the midrib (quadratic Bézier), then a short vein swept toward the tip.
    const px = 2 * u * t * midX + t * t * tipX;
    const py = 2 * u * t * midY + t * t * -len;
    const reach = hw * 0.62 * Math.sin(Math.PI * Math.min(1, t * 1.15));
    const rise = len * 0.13;
    for (const side of [-1, 1]) {
      nodes.push({
        kind: "path",
        d: `M ${F(px)} ${F(py)} Q ${F(px + side * reach * 0.6)} ${F(py - rise * 0.35)} ${F(px + side * reach)} ${F(py - rise)}`,
        paint: solid(shade(color, 0.42), 0.55),
        stroke: { width: line * 0.5 },
      });
    }
  }

  nodes.push(
    {
      kind: "path",
      d: midrib,
      paint: solid(glow(color, 0.5), 0.75),
      stroke: { width: line * 0.6 },
    },
    keyline(outline, ink(color), line),
  );
  return nodes;
}
