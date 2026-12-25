// Cabomba (rong đuôi chồn): a feathery back-layer stem plant — a thin bare
// stalk carrying tiny paired needle-leaflets in whorls along its length.
// Shares the back-layer grass line with `vallisneria` (a plain thin blade)
// and `kelp` (a broad dark silhouette frond) but reads as neither: a fine,
// textured stalk distinct from both at a glance.
//
// Local space: origin at the base, +y down, stalk growing to -y — same
// convention as every other back-layer generator in this tree.

import type { Node, XY } from "@/shared/aquarium/core/ir";
import { unionBox } from "@/shared/aquarium/core/ir";
import { DEFAULT_SCENE_DESIGN } from "@/shared/aquarium/scene/scene-design";
import type { Generator } from "@/shared/aquarium/scene/types";
import { makeRng } from "@/shared/lib/rng";

import { contactShadow } from "./ground";
import { catmullRomSample, ribbonPath } from "./ribbon";

const DESIGN = DEFAULT_SCENE_DESIGN.species.cabomba;
const CONTACT = DEFAULT_SCENE_DESIGN.contact;

/** Needles drawn to each side of the stalk per whorl. */
const NEEDLES_PER_SIDE = 4;

export const generateCabomba: Generator = ({ seed, scale }) => {
  // Read at call time — see anubias.ts's identical note on why.
  const STALK_COLOR = DESIGN.stalkColor;
  const LEAFLET_COLORS = [DESIGN.leafletColor1, DESIGN.leafletColor2, DESIGN.leafletColor3];
  const rng = makeRng(`cabomba-${seed}`);
  const stalkCount = DESIGN.stalkCountMin + Math.floor(rng() * DESIGN.stalkCountRange);
  const nodes: Node[] = [];
  // Under the whole stalk cluster — sized from the cluster's SPREAD
  // (`stalkSpacing` x count), not one stalk's width, which at 1.6px would
  // give a pool smaller than the plant's own stem. See gen/ground.ts.
  const ground = contactShadow(
    (((stalkCount - 1) * DESIGN.stalkSpacing) / 2 + DESIGN.leafletLenMin * 2.2) *
      scale *
      CONTACT.radiusFactor,
    CONTACT.strength,
    CONTACT.squash,
  );
  nodes.push(ground.node);
  let bbox = ground.box;

  for (let i = 0; i < stalkCount; i++) {
    const height = (DESIGN.heightMin + rng() * DESIGN.heightRange) * scale;
    const lean = (i - (stalkCount - 1) / 2) * DESIGN.leanBase + (rng() - 0.5) * DESIGN.leanJitter;
    const curve = (rng() - 0.5) * DESIGN.curveRange;
    const baseX = (i - (stalkCount - 1) / 2) * DESIGN.stalkSpacing * scale;
    const spine: XY[] = [
      { x: baseX, y: 0 },
      { x: baseX + lean, y: -height * 0.4 },
      { x: baseX + lean + curve, y: -height * 0.8 },
      { x: baseX + lean + curve * 1.4, y: -height },
    ];
    const stalkWidth = (DESIGN.stalkWidthMin + rng() * DESIGN.stalkWidthRange) * scale;
    nodes.push({
      kind: "path",
      d: ribbonPath(spine, (t) => stalkWidth * (1 - t * 0.4)),
      paint: { type: "solid", color: STALK_COLOR },
    });

    // Whorls: at every few stations up the stalk, a fan of fine needles to
    // each side, angled toward the tip. Each whorl is a few plain strokes —
    // radial symmetry is invisible at this size, the bottlebrush outline is
    // all that reads. Needles are batched into one path per colour, so a
    // stalk costs three draw calls however many whorls it carries.
    const sampled = catmullRomSample(spine);
    const batches: string[] = ["", "", ""];
    let whorl = 0;
    for (let s = 3; s < sampled.length - 1; s += 2) {
      const p = sampled[s];
      const prev = sampled[Math.max(0, s - 1)];
      const next = sampled[Math.min(sampled.length - 1, s + 1)];
      const tangent = Math.atan2(next.y - prev.y, next.x - prev.x);
      const t = s / (sampled.length - 1);
      // Whorls are fullest mid-stalk and close up toward the growing tip.
      const len =
        (DESIGN.leafletLenMin + rng() * DESIGN.leafletLenRange) *
        scale *
        (0.6 + 0.4 * Math.sin(Math.PI * Math.min(1, t * 1.05)));
      for (const side of [-1, 1]) {
        for (let k = 0; k < NEEDLES_PER_SIDE; k++) {
          const a = tangent + side * (0.5 + (k / (NEEDLES_PER_SIDE - 1)) * 1.0);
          const l = len * (0.75 + 0.25 * Math.sin((Math.PI * (k + 0.5)) / NEEDLES_PER_SIDE));
          batches[whorl % 3] +=
            `M ${p.x.toFixed(1)} ${p.y.toFixed(1)} L ${(p.x + Math.cos(a) * l).toFixed(1)} ${(p.y + Math.sin(a) * l).toFixed(1)} `;
        }
      }
      whorl++;
    }
    batches.forEach((d, c) => {
      if (!d) return;
      nodes.push({
        kind: "path",
        d,
        paint: { type: "solid", color: LEAFLET_COLORS[c] },
        stroke: { width: 1.5 * scale },
      });
    });

    bbox = unionBox(bbox, {
      x: baseX + lean + curve * 1.4 - height * 0.3,
      y: -height,
      width: height * 0.6,
      height,
    });
  }

  return { nodes, bbox, anchors: [], swayHeight: DESIGN.swayHeightFactor * scale };
};
