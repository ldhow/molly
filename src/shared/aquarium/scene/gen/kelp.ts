// Tall kelp: a few broad, wavy fronds reaching well up into the frame. It
// exists to frame the tank's edges and give the scene height — the tall dark
// walls either side of an open pond — so it is drawn bold and simple: a
// ribbon that snakes as it rises, one shaded edge, one pale midrib.
//
// Distinct from `vallisneria` (thin straight grass, background filler): kelp
// fronds are several times wider, darker, and they WAVE. The side-to-side
// snaking is the species' whole silhouette — the previous straight fronds
// read as planks leaning against the glass.
//
// Local space: origin at the base, +y down, fronds growing to -y.

import type { Node, XY } from "@/shared/aquarium/core/ir";
import { unionBox } from "@/shared/aquarium/core/ir";
import { DEFAULT_SCENE_DESIGN } from "@/shared/aquarium/scene/scene-design";
import type { Generator } from "@/shared/aquarium/scene/types";
import { makeRng } from "@/shared/lib/rng";

import { contactShadow } from "./ground";
import { flatBand, ribbonPath } from "./ribbon";
import { glow, ink, keyline, LINE, shade, solid } from "./style";

const DESIGN = DEFAULT_SCENE_DESIGN.species.kelp;
const LIGHT = DEFAULT_SCENE_DESIGN.lighting;
const CONTACT = DEFAULT_SCENE_DESIGN.contact;
const LIGHT_DIR: XY = { x: LIGHT.dirX, y: LIGHT.dirY };

/** Control points per frond. Enough that each half-wave gets its own point. */
const SPINE_POINTS = 9;

export const generateKelp: Generator = ({ seed, scale, mirror }) => {
  // Read at call time — see anubias.ts's identical note on why.
  const FROND_COLORS = [DESIGN.color1, DESIGN.color2, DESIGN.color3];
  const rng = makeRng(`kelp-${seed}`);
  const dir = mirror ? -1 : 1;
  const frondCount = DESIGN.frondCountMin + Math.floor(rng() * DESIGN.frondCountRange);
  const spacing = DESIGN.widthMin * 0.55;
  const nodes: Node[] = [];
  // Pushed FIRST so every frond draws over it — the pool is under the clump, not on it.
  const ground = contactShadow(
    (DESIGN.widthMin + frondCount * spacing * 0.5) * scale * CONTACT.radiusFactor,
    CONTACT.strength,
    CONTACT.squash,
  );
  nodes.push(ground.node);
  let bbox = ground.box;

  // Tallest fronds are generated first so they sit at the back of the clump.
  const fronds = Array.from({ length: frondCount }, (_, i) => ({
    i,
    // Tall on purpose — see `KelpDesign.heightMin`'s doc comment in
    // scene-design.ts: `compose.ts`'s `sizeFactorFor` clamps decor scale, so
    // these numbers are chosen POST-clamp to actually reach near the top of
    // frame — don't tune them against the raw value.
    height: (DESIGN.heightMin + rng() * DESIGN.heightRange) * scale,
    // Fronds fan outward from the base, leaning away from the tank centre so
    // an edge-placed clump frames the scene instead of leaning into it.
    lean: dir * (DESIGN.leanMin + rng() * DESIGN.leanRange) * scale,
    curve: dir * (DESIGN.curveMin + rng() * DESIGN.curveRange) * scale,
    width: (DESIGN.widthMin + rng() * DESIGN.widthRange) * scale,
    waves: DESIGN.wavesMin + rng() * DESIGN.wavesRange,
    phase: rng() * Math.PI * 2,
  })).sort((a, b) => b.height - a.height);

  for (const f of fronds) {
    const baseX = dir * (f.i - (frondCount - 1) / 2) * spacing * scale;
    const amp = f.width * DESIGN.waveAmp;
    const spine: XY[] = [];
    for (let j = 0; j < SPINE_POINTS; j++) {
      const t = j / (SPINE_POINTS - 1);
      // The wave grows from nothing at the holdfast: a frond is anchored at
      // its base and only free to swing higher up.
      const wave = Math.sin(t * f.waves * Math.PI + f.phase) * amp * Math.min(1, t * 2.2);
      spine.push({ x: baseX + f.lean * t + f.curve * t * t + wave, y: -f.height * t });
    }
    // Narrow stalk, broad blade, rounded-off tip — a kelp blade ends bluntly,
    // unlike a grass tip.
    const widthAt = (t: number) => {
      const swell = 0.42 + 0.58 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.95) ** 0.8);
      const tip = t > 0.9 ? Math.sqrt(Math.max(0, 1 - ((t - 0.9) / 0.1) ** 2)) : 1;
      return f.width * swell * Math.max(0.12, tip) * (1 + 0.07 * Math.sin(t * 31 + f.phase));
    };
    const d = ribbonPath(spine, widthAt);
    const color = FROND_COLORS[f.i % FROND_COLORS.length];
    nodes.push(
      { kind: "path", d, paint: solid(color) },
      {
        kind: "path",
        d: flatBand(spine, widthAt, -0.32, 0.4, LIGHT_DIR),
        clip: d,
        paint: solid(shade(color, 0.3)),
      },
      {
        kind: "path",
        d: ribbonPath(spine, (t) => widthAt(t) * 0.13),
        paint: solid(glow(color, 0.34), 0.85),
      },
      keyline(d, ink(color), LINE),
    );
    let minX = Infinity;
    let maxX = -Infinity;
    for (const p of spine) {
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
    }
    bbox = unionBox(bbox, {
      x: minX - f.width,
      y: -f.height - 4,
      width: maxX - minX + f.width * 2,
      height: f.height + 4,
    });
  }

  return { nodes, bbox, anchors: [], swayHeight: DESIGN.swayHeightFactor * scale };
};
