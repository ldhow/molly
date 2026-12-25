// Stem plants growing straight from the substrate (no attachment support —
// unlike anubias, these aren't epiphytes):
//
// - vallisneria: a handful of long, flowing strap blades — the classic
//   background "grass", its tips folding over where they run out of water.
// - stemBush / rotala: upright stems carrying opposite PAIRS of small leaves
//   all the way up, largest in the middle and closing to a bud at the tip.
//   One body, two palettes.
//
// Local space: origin at the base, +y down, everything authored growing to -y.

import type { Node, XY } from "@/shared/aquarium/core/ir";
import { unionBox } from "@/shared/aquarium/core/ir";
import { DEFAULT_SCENE_DESIGN } from "@/shared/aquarium/scene/scene-design";
import type { GeneratedPiece, Generator, GeneratorArgs } from "@/shared/aquarium/scene/types";
import { makeRng } from "@/shared/lib/rng";

import { contactShadow } from "./ground";
import { leafNodes } from "./leaf";
import { catmullRomSample, flatBand, lightInLocalSpace, ribbonPath, spinePath } from "./ribbon";
import { glow, ink, keyline, LINE, solid } from "./style";

const VALLISNERIA_DESIGN = DEFAULT_SCENE_DESIGN.species.vallisneria;
const STEM_BUSH_DESIGN = DEFAULT_SCENE_DESIGN.species.stemBush;
const ROTALA_DESIGN = DEFAULT_SCENE_DESIGN.species.rotala;
const LIGHT = DEFAULT_SCENE_DESIGN.lighting;
const LIGHT_DIR: XY = { x: LIGHT.dirX, y: LIGHT.dirY };
const CONTACT = DEFAULT_SCENE_DESIGN.contact;

export const generateVallisneria: Generator = ({ seed, scale }) => {
  // Read at call time — see anubias.ts's identical note on why.
  const BLADE_COLORS = [
    VALLISNERIA_DESIGN.color1,
    VALLISNERIA_DESIGN.color2,
    VALLISNERIA_DESIGN.color3,
  ];
  const rng = makeRng(`vallisneria-${seed}`);
  const D = VALLISNERIA_DESIGN;
  const bladeCount = D.bladeCountMin + Math.floor(rng() * D.bladeCountRange);
  const nodes: Node[] = [];
  // Grounding pool under the whole clump — pushed first, so blades draw over
  // it. Sized from the clump's spread, not one blade's width.
  const ground = contactShadow(
    (((bladeCount - 1) * D.bladeSpacing) / 2 + D.widthMin * 1.6) * scale * CONTACT.radiusFactor,
    CONTACT.strength,
    CONTACT.squash,
  );
  nodes.push(ground.node);
  let bbox = ground.box;

  for (let i = 0; i < bladeCount; i++) {
    const height = (D.heightMin + rng() * D.heightRange) * scale;
    const lean = ((i - (bladeCount - 1) / 2) * D.leanBase + (rng() - 0.5) * D.leanJitter) * scale;
    const curve = (rng() - 0.5) * D.curveRange * scale;
    const baseX = (i - (bladeCount - 1) / 2) * D.bladeSpacing * scale;
    // The last point folds the tip over in the direction the blade was
    // already curving — a strap leaf that has outgrown the water column
    // trails along the surface rather than stopping dead.
    const fold = Math.sign(curve || 1) * height * (0.03 + rng() * 0.05);
    const spine: XY[] = [
      { x: baseX, y: 0 },
      { x: baseX + lean, y: -height * 0.4 },
      { x: baseX + lean + curve, y: -height * 0.78 },
      { x: baseX + lean + curve * 1.45 + fold * 0.3, y: -height * 0.93 },
      { x: baseX + lean + curve * 1.5 + fold, y: -height },
    ];
    const width = (D.widthMin + rng() * D.widthRange) * scale;
    const widthAt = (t: number) => width * (0.7 + 0.3 * Math.sin(Math.PI * t)) * (1 - t ** 3 * 0.8);
    const d = ribbonPath(spine, widthAt);
    const color = BLADE_COLORS[i % BLADE_COLORS.length];
    nodes.push(
      { kind: "path", d, paint: solid(color) },
      {
        kind: "path",
        d: flatBand(spine, widthAt, 0.25, 0.5, LIGHT_DIR),
        clip: d,
        paint: solid(glow(color, 0.2)),
      },
      keyline(d, ink(color), LINE * 0.7, 0.8),
    );
    const reach = lean + curve * 1.5 + fold;
    bbox = unionBox(bbox, {
      x: baseX + Math.min(0, reach) - width,
      y: -height - 2,
      width: Math.abs(reach) + width * 2,
      height: height + 2,
    });
  }
  return { nodes, bbox, anchors: [], swayHeight: D.swayHeightFactor * scale };
};

type StemPlantDesign = (typeof DEFAULT_SCENE_DESIGN.species)["stemBush"];

/** Shared body for stemBush and rotala — see this file's header. */
function generateStemPlant(
  design: StemPlantDesign,
  rngSeedPrefix: string,
  { seed, scale }: GeneratorArgs,
): GeneratedPiece {
  const LEAF_COLORS = [design.leafColor1, design.leafColor2, design.leafColor3];
  const rng = makeRng(`${rngSeedPrefix}-${seed}`);
  const D = design;
  const stemCount = D.stemCountMin + Math.floor(rng() * D.stemCountRange);
  const spacing = D.leafLenMin * 0.45 * scale;
  const nodes: Node[] = [];
  const ground = contactShadow(
    Math.max(6 * scale, ((stemCount * spacing) / 2 + D.leafLenMin * scale) * CONTACT.radiusFactor),
    CONTACT.strength,
    CONTACT.squash,
  );
  nodes.push(ground.node);
  let bbox = ground.box;

  // Outer stems first, centre last: the middle of the clump is nearest the
  // viewer, so it must overlap its neighbours rather than sit behind them.
  const order = Array.from({ length: stemCount }, (_, i) => i).sort(
    (a, b) => Math.abs(b - (stemCount - 1) / 2) - Math.abs(a - (stemCount - 1) / 2),
  );
  const stems = Array.from({ length: stemCount }, (_, i) => {
    const off = i - (stemCount - 1) / 2;
    return {
      baseX: off * spacing,
      // Degrees off vertical at the tip.
      fan: off * (D.angleSpreadBase + rng() * D.angleSpreadRange) * 0.42,
      // Middle stems stand tallest, so the clump crowns instead of flat-topping.
      height:
        (D.stemLenMin + rng() * D.stemLenRange) *
        D.heightFactor *
        scale *
        (1 - 0.22 * Math.abs(off / Math.max(1, (stemCount - 1) / 2))),
      wobble: (rng() - 0.5) * 10 * scale,
      colorShift: Math.floor(rng() * 3),
    };
  });

  for (const idx of order) {
    const s = stems[idx];
    const tipDx = Math.sin((s.fan * Math.PI) / 180) * s.height;
    const spine: XY[] = [
      { x: s.baseX, y: 0 },
      { x: s.baseX + tipDx * 0.25 + s.wobble, y: -s.height * 0.4 },
      { x: s.baseX + tipDx * 0.65 - s.wobble * 0.5, y: -s.height * 0.75 },
      { x: s.baseX + tipDx, y: -s.height },
    ];
    nodes.push({
      kind: "path",
      d: spinePath(spine),
      paint: solid(D.stemColor),
      stroke: { width: 1.7 * scale },
    });

    const samples = catmullRomSample(spine, 12);
    const leafLen = (D.leafLenMin + rng() * D.leafLenRange) * scale;
    const pairs = Math.max(3, Math.round(s.height / (leafLen * D.nodeSpacing)));
    for (let k = 1; k <= pairs; k++) {
      const t = k / pairs;
      const at = Math.min(samples.length - 1, Math.round(t * (samples.length - 1)));
      const p = samples[at];
      const prev = samples[Math.max(0, at - 1)];
      const next = samples[Math.min(samples.length - 1, at + 1)];
      const stemDeg = (Math.atan2(next.y - prev.y, next.x - prev.x) * 180) / Math.PI + 90;
      // Leaves are small where the stem leaves the sand, full mid-stem, and
      // close up again into the growing tip.
      const size = leafLen * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, t * 0.92) ** 0.75));
      const color = LEAF_COLORS[(k + s.colorShift) % LEAF_COLORS.length];
      // The topmost pair closes to a bud; lower pairs open wide.
      const open = k === pairs ? 18 : 48 + rng() * 16 - t * 14;
      for (const side of [-1, 1]) {
        const rot = stemDeg + side * open;
        nodes.push({
          kind: "group",
          children: leafNodes({
            len: size,
            width: size * D.leafWidthFactor,
            bend: side * 0.08,
            color,
            litLeft: lightInLocalSpace(LIGHT_DIR, rot).x < 0,
            line: LINE * 0.62,
          }),
          transform: { translateX: p.x, translateY: p.y, rotateDeg: rot },
        });
      }
    }

    const reach = leafLen * 1.1;
    const left = Math.min(...spine.map((q) => q.x)) - reach;
    const right = Math.max(...spine.map((q) => q.x)) + reach;
    bbox = unionBox(bbox, {
      x: left,
      y: -s.height - reach,
      width: right - left,
      height: s.height + reach,
    });
  }
  return { nodes, bbox, anchors: [], swayHeight: D.swayHeightFactor * scale };
}

export const generateStemBush: Generator = (args) =>
  generateStemPlant(STEM_BUSH_DESIGN, "stembush", args);

/** Red-stem accent (rotala/ludwigia style) — the same stem-plant body as stemBush, just a warmer palette and a distinct rng stream so it never coincides with a stemBush placement using the same seed. */
export const generateRotala: Generator = (args) => generateStemPlant(ROTALA_DESIGN, "rotala", args);
