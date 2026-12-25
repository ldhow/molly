// Amazon sword (Echinodorus): a rosette of long lance leaves fanning from a
// single crown at the substrate. The scene's "tall spray" silhouette — every
// leaf leaves the same point, the outer ones arching over under their own
// weight, the inner ones standing nearly straight.
//
// Local space: origin at the crown, +y down, leaves authored growing to -y
// (`leaf.ts`) and placed with a group transform.

import type { Node, XY } from "@/shared/aquarium/core/ir";
import { unionBox } from "@/shared/aquarium/core/ir";
import { DEFAULT_SCENE_DESIGN } from "@/shared/aquarium/scene/scene-design";
import type { Generator } from "@/shared/aquarium/scene/types";
import { makeRng } from "@/shared/lib/rng";

import { contactShadow } from "./ground";
import { leafNodes } from "./leaf";
import { lightInLocalSpace } from "./ribbon";
import { ink, solid } from "./style";

const DESIGN = DEFAULT_SCENE_DESIGN.species.sword;
const LIGHT = DEFAULT_SCENE_DESIGN.lighting;
const CONTACT = DEFAULT_SCENE_DESIGN.contact;
const LIGHT_DIR: XY = { x: LIGHT.dirX, y: LIGHT.dirY };

export const generateSwordPlant: Generator = ({ seed, scale }) => {
  // Read at call time — see anubias.ts's identical note on why.
  const LEAF_COLORS = [DESIGN.leafMidColor, DESIGN.leafDarkColor];
  const rng = makeRng(`sword-${seed}`);
  const leafCount = DESIGN.leafCountMin + Math.floor(rng() * DESIGN.leafCountRange);
  const ground = contactShadow(
    (DESIGN.leafLenMin + DESIGN.leafLenRange * 0.5) * 0.42 * scale * CONTACT.radiusFactor,
    CONTACT.strength,
    CONTACT.squash,
  );
  const nodes: Node[] = [
    // First element so the crown and every leaf draw over it.
    ground.node,
    { kind: "circle", cx: 0, cy: 0, r: 4.5 * scale, paint: solid(ink(DESIGN.leafDarkColor)) },
  ];
  let bbox = unionBox(
    { x: -6 * scale, y: -6 * scale, width: 12 * scale, height: 12 * scale },
    ground.box,
  );

  const leaves = Array.from({ length: leafCount }, (_, i) => {
    const off = i - (leafCount - 1) / 2;
    return {
      off,
      rot:
        off * (DESIGN.spreadMin + rng() * DESIGN.spreadRange) + (rng() - 0.5) * DESIGN.angleJitter,
      // Inner leaves are the young, tall ones; the outer ring is older and shorter.
      len:
        (DESIGN.leafLenMin + rng() * DESIGN.leafLenRange) *
        scale *
        (1 - 0.18 * Math.abs(off / Math.max(1, (leafCount - 1) / 2))),
      widthFactor: DESIGN.leafWidthFactorMin + rng() * DESIGN.leafWidthFactorRange,
      droop: DESIGN.droopMin + rng() * DESIGN.droopRange,
      color: LEAF_COLORS[i % LEAF_COLORS.length],
    };
  });
  // Outermost first, so the upright centre overlaps the arching outer ring.
  leaves.sort((a, b) => Math.abs(b.off) - Math.abs(a.off));

  for (const leaf of leaves) {
    nodes.push({
      kind: "group",
      children: leafNodes({
        len: leaf.len,
        width: leaf.len * leaf.widthFactor,
        // `droop` was authored in px at leaf scale; as a fraction of length
        // it becomes the tip's outward curl.
        bend:
          Math.sign(leaf.off || 1) *
          (leaf.droop / 100) *
          Math.min(1, Math.abs(leaf.off) * 0.6 + 0.3),
        color: leaf.color,
        litLeft: lightInLocalSpace(LIGHT_DIR, leaf.rot).x < 0,
        veins: 2,
      }),
      transform: { rotateDeg: leaf.rot },
    });
    const reach = leaf.len * 1.1 + 2;
    bbox = unionBox(bbox, { x: -reach, y: -reach, width: reach * 2, height: reach + 4 });
  }

  return { nodes, bbox, anchors: [], swayHeight: DESIGN.swayHeightFactor * scale };
};
