// Carpet plant (dwarf hairgrass): a low mat of short upright blades hugging
// the substrate. Unlike every other front/mid species it is deliberately
// short — see `CarpetDesign.heightMax` in scene-design.ts — so it reads as
// texture on the sand, not a silhouette competing with the taller plants for
// the "clear centre" invariants `verify-aquarium.ts` enforces.
//
// Local space: origin at the base CENTER, +y down, blades growing to -y.

import type { Node } from "@/shared/aquarium/core/ir";
import { DEFAULT_SCENE_DESIGN } from "@/shared/aquarium/scene/scene-design";
import type { Generator } from "@/shared/aquarium/scene/types";
import { makeRng } from "@/shared/lib/rng";

import { contactShadow } from "./ground";
import { glow, ink, solid } from "./style";

const DESIGN = DEFAULT_SCENE_DESIGN.species.carpet;
const CONTACT = DEFAULT_SCENE_DESIGN.contact;

const F = (n: number) => n.toFixed(1);

export const generateCarpet: Generator = ({ seed, scale }) => {
  // Read at call time — see anubias.ts's identical note on why. Darkest
  // first: rows are drawn back to front, and the back one is in shade.
  const ROWS = [ink(DESIGN.leafColor2), DESIGN.leafColor2, DESIGN.leafColor1, DESIGN.leafColor3];
  const rng = makeRng(`carpet-${seed}`);
  const clumps = DESIGN.clumpCountMin + Math.floor(rng() * DESIGN.clumpCountRange);
  const spread = (DESIGN.spreadMin + rng() * DESIGN.spreadRange) * scale;
  const tall = DESIGN.heightMax * scale;
  const ground = contactShadow(spread * 0.55, CONTACT.strength, 0.14);
  const nodes: Node[] = [ground.node];

  ROWS.forEach((color, row) => {
    // One path per row: every blade is a stroke, so a mat of ~50 blades
    // costs four draw calls.
    let d = "";
    for (let c = 0; c < clumps; c++) {
      const u = ((c + rng()) / clumps) * 2 - 1;
      const x = u * spread * 0.5;
      // Domed: tallest mid-mat, running out to nothing at both ends.
      const h =
        tall * (1.1 - row * 0.2) * (0.35 + 0.65 * Math.sqrt(1 - u * u)) * (0.75 + rng() * 0.4);
      const lean = (u * 0.35 + (rng() - 0.5) * 0.5) * h;
      const y = row * 0.8 * scale;
      d += `M ${F(x)} ${F(y)} Q ${F(x + lean * 0.2)} ${F(y - h * 0.6)} ${F(x + lean)} ${F(y - h)} `;
    }
    nodes.push({
      kind: "path",
      d,
      paint: solid(row === 3 ? glow(color, 0.12) : color),
      stroke: { width: (row === 0 ? 1.5 : 0.8) * DESIGN.leafRadiusMin * scale },
    });
  });

  const pad = DESIGN.leafRadiusMin * 2 * scale;
  const top = -tall * 1.3 - pad;
  return {
    nodes,
    bbox: {
      x: -spread * 0.75 - pad,
      y: top,
      width: spread * 1.5 + pad * 2,
      height: -top + ground.box.height,
    },
    anchors: [],
    swayHeight: 0,
  };
};
