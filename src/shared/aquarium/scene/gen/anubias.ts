// Anubias (cây ráy): a short rhizome with several broad spade leaves on
// arching stalks. Grows either straight from the substrate (`attachTo`
// absent) or mounted onto a driftwood anchor — the epiphyte look real
// anubias is usually kept in, tied to wood rather than planted in substrate.
//
// Local space: origin at the rhizome (the substrate or the driftwood
// anchor), +y down (matches the rest of the tree). Each leaf is authored
// pointing straight up from its own stalk tip (`leaf.ts`), then placed with a
// `group` transform — see `core/ir.ts`'s `GroupTransform` — instead of
// hand-rotating path coordinates.

import type { Node, XY } from "@/shared/aquarium/core/ir";
import { unionBox } from "@/shared/aquarium/core/ir";
import { DEFAULT_SCENE_DESIGN } from "@/shared/aquarium/scene/scene-design";
import type { Generator } from "@/shared/aquarium/scene/types";
import { makeRng } from "@/shared/lib/rng";

import { contactShadow } from "./ground";
import { leafNodes } from "./leaf";
import { lightInLocalSpace } from "./ribbon";
import { ink, LINE, shade, solid } from "./style";

const DESIGN = DEFAULT_SCENE_DESIGN.species.anubias;
const LIGHT = DEFAULT_SCENE_DESIGN.lighting;
const CONTACT = DEFAULT_SCENE_DESIGN.contact;
const LIGHT_DIR: XY = { x: LIGHT.dirX, y: LIGHT.dirY };

const F = (n: number) => n.toFixed(2);

export const generateAnubias: Generator = ({ seed, scale, attachTo }) => {
  // Read at call time (not hoisted to module scope) so a live-edited colour
  // in `DEFAULT_SCENE_DESIGN` — e.g. from `yarn aquarium:design`'s Scene tab
  // — is picked up on the next bake, not frozen at import time.
  const LEAF_COLORS = [DESIGN.leafMidColor, DESIGN.leafDarkColor];
  const rng = makeRng(`anubias-${seed}`);
  // Mounted on a branch, the rosette follows the branch only a little — a
  // plant turns toward the light, so even on a sideways limb it grows up.
  const up = DESIGN.unattachedBaseAngle;
  const baseAngle = attachTo ? up + (attachTo.angleDeg - up) * 0.3 : up;
  const leafCount = DESIGN.leafCountMin + Math.floor(rng() * DESIGN.leafCountRange);
  const span = DESIGN.rhizomeSpan * scale;
  const nodes: Node[] = [];
  let bbox = { x: -span - 2, y: -span - 2, width: span * 2 + 4, height: span * 2 + 4 };

  // Only a plant rooted in the sand casts onto it — one tied to a branch has
  // nothing underneath to cast a pool on.
  if (!attachTo) {
    const ground = contactShadow(
      DESIGN.leafLenMin * 0.6 * scale * CONTACT.radiusFactor,
      CONTACT.strength,
      CONTACT.squash,
    );
    nodes.push(ground.node);
    bbox = unionBox(bbox, ground.box);
  }

  // The rhizome: a stubby creeping stem the stalks rise from.
  nodes.push({
    kind: "path",
    d: `M ${F(-span)} 0 L ${F(span)} ${F(-DESIGN.rhizomeTilt * scale)}`,
    paint: solid(ink(DESIGN.leafDarkColor)),
    stroke: { width: DESIGN.rhizomeWidth * scale + LINE },
  });

  const leaves = Array.from({ length: leafCount }, (_, i) => {
    const off = i - (leafCount - 1) / 2;
    return {
      off,
      angleDeg:
        baseAngle +
        off * (DESIGN.spreadBase + rng() * DESIGN.spreadRange) +
        (rng() - 0.5) * DESIGN.angleJitter,
      stemLen: (DESIGN.stemLenMin + rng() * DESIGN.stemLenRange) * scale,
      leafLen: (DESIGN.leafLenMin + rng() * DESIGN.leafLenRange) * scale,
      widthFactor: DESIGN.leafWidthFactorMin + rng() * DESIGN.leafWidthFactorRange,
      color: LEAF_COLORS[i % LEAF_COLORS.length],
    };
  });
  // Outermost leaves first, so the upright centre ones overlap them.
  leaves.sort((a, b) => Math.abs(b.off) - Math.abs(a.off));

  for (const leaf of leaves) {
    const rad = (leaf.angleDeg * Math.PI) / 180;
    const tipX = Math.cos(rad) * leaf.stemLen;
    const tipY = Math.sin(rad) * leaf.stemLen;
    // A leaf's weight pulls it over the further it leans from upright.
    const droop = leaf.off * DESIGN.droopPerLeaf;
    const rot = leaf.angleDeg + 90 + droop;

    nodes.push({
      kind: "path",
      d: `M 0 0 L ${F(tipX)} ${F(tipY)}`,
      paint: solid(shade(DESIGN.leafDarkColor, 0.35)),
      stroke: { width: DESIGN.stemWidth * scale + LINE * 0.6 },
    });
    nodes.push({
      kind: "group",
      children: leafNodes({
        len: leaf.leafLen,
        width: leaf.leafLen * leaf.widthFactor,
        bend: Math.max(-0.22, Math.min(0.22, leaf.off * 0.07)),
        color: leaf.color,
        // Authored pointing up, then rotated — so the light must be
        // counter-rotated into leaf space, or every leaf in the rosette ends
        // up lit from its own left and the plant has no light source at all.
        litLeft: lightInLocalSpace(LIGHT_DIR, rot).x < 0,
        veins: 3,
      }),
      transform: { translateX: tipX, translateY: tipY, rotateDeg: rot },
    });

    // A circle of the leaf's full reach around its stalk tip safely bounds
    // the rotated blade without the trig (layout/bake bounds, not clipping).
    const reach = leaf.leafLen * 1.08 + 2;
    bbox = unionBox(bbox, {
      x: tipX - reach,
      y: tipY - reach,
      width: reach * 2,
      height: reach * 2,
    });
  }

  return { nodes, bbox, anchors: [], swayHeight: DESIGN.swayHeightFactor * scale };
};
