// Ground-cover decor: two species that dress the substrate line itself
// rather than growing up from it.
//
// - substrateMound: a wide, low rise in the sand — real scapes slope the
//   substrate up at the back and sides (aquascaping "hardscape" convention);
//   a perfectly flat sand band read as the least real-tank thing in the
//   scene. Smooth and rounded, not jagged like `rock.ts`'s stone — it's
//   sand, not rock.
// - pebbles: a small scatter of rounded stones at the front, breaking up
//   the substrate/glass seam a single flat sand edge leaves visible.
//
// Local space for both: origin at the base CENTER (bottom edge on y=0),
// extending upward (-y) — same convention as `rock.ts`.

import type { Node, XY } from "@/shared/aquarium/core/ir";
import { DEFAULT_SCENE_DESIGN } from "@/shared/aquarium/scene/scene-design";
import type { Generator } from "@/shared/aquarium/scene/types";
import { makeRng } from "@/shared/lib/rng";

import { catmullRomSample, polylinePath } from "./ribbon";
import { ellipsePath, glow, ink, keyline, LINE, solid } from "./style";

const MOUND_DESIGN = DEFAULT_SCENE_DESIGN.species.substrateMound;
const PEBBLES_DESIGN = DEFAULT_SCENE_DESIGN.species.pebbles;

export const generateSubstrateMound: Generator = ({ seed, scale }) => {
  // Read at call time — see anubias.ts's identical note on why.
  const MOUND_TOP = MOUND_DESIGN.topColor;
  const MOUND_BOTTOM = MOUND_DESIGN.bottomColor;
  const rng = makeRng(`substrate-mound-${seed}`);
  const D = MOUND_DESIGN;
  const width = (D.widthMin + rng() * D.widthRange) * scale;
  const height = (D.heightMin + rng() * D.heightRange) * scale;
  const vertexCount = D.vertexCountMin + Math.floor(rng() * D.vertexCountRange);

  // A smooth cosine hump, not a jagged rock silhouette — sand slumps into a
  // rounded rise, it doesn't facet. Small per-vertex jitter keeps it from
  // reading as a perfect, obviously-generated curve.
  const points: XY[] = [];
  for (let i = 0; i <= vertexCount; i++) {
    const t = i / vertexCount;
    const x = (t - 0.5) * width;
    const hump = Math.cos((t - 0.5) * Math.PI);
    const jitter = D.jitterMin + rng() * D.jitterRange;
    points.push({ x, y: -height * hump * jitter });
  }
  points.push({ x: width / 2, y: 0 });
  points.unshift({ x: -width / 2, y: 0 });

  // The rise continues BELOW the bed line as a skirt that fades out over the
  // sand, so it grows out of the substrate instead of sitting on it like a
  // cut-out with a ruled bottom edge.
  const skirt = height * 0.5;
  const crest = polylinePath(catmullRomSample(points));
  const d = `${crest} Q 0 ${skirt * 2} ${-width / 2} 0 Z`;
  const nodes: Node[] = [
    {
      kind: "path",
      d,
      paint: {
        type: "linear",
        from: { x: 0, y: -height },
        to: { x: 0, y: skirt },
        stops: [
          { offset: 0, color: MOUND_TOP },
          { offset: 0.66, color: MOUND_BOTTOM },
          { offset: 1, color: `${MOUND_BOTTOM}00` },
        ],
      },
    },
    {
      kind: "path",
      d: crest,
      // Fades out toward both feet, where the rise is no longer an edge.
      paint: {
        type: "linear",
        from: { x: -width / 2, y: 0 },
        to: { x: width / 2, y: 0 },
        stops: [
          { offset: 0.12, color: `${glow(MOUND_TOP, 0.3)}00` },
          { offset: 0.4, color: `${glow(MOUND_TOP, 0.3)}99` },
          { offset: 0.6, color: `${glow(MOUND_TOP, 0.3)}99` },
          { offset: 0.88, color: `${glow(MOUND_TOP, 0.3)}00` },
        ],
      },
      stroke: { width: 1.6 },
    },
  ];

  return {
    nodes,
    bbox: { x: -width / 2, y: -height * 1.1, width, height: height * 1.1 + skirt },
    anchors: [],
    swayHeight: 0,
  };
};

export const generatePebbles: Generator = ({ seed, scale }) => {
  // Read at call time — see anubias.ts's identical note on why.
  const PEBBLE_COLORS = [PEBBLES_DESIGN.color1, PEBBLES_DESIGN.color2, PEBBLES_DESIGN.color3];
  const PEBBLE_HIGHLIGHT = PEBBLES_DESIGN.highlightColor;
  const rng = makeRng(`pebbles-${seed}`);
  const D = PEBBLES_DESIGN;
  const count = D.countMin + Math.floor(rng() * D.countRange);
  const spread = (D.spreadMin + rng() * D.spreadRange) * scale;
  const nodes: Node[] = [];
  let minX = 0;
  let maxX = 0;
  let maxR = 0;

  for (let i = 0; i < count; i++) {
    const r = (D.radiusMin + rng() * D.radiusRange) * scale;
    const cx = (rng() - 0.5) * spread;
    const cy = -r * (0.35 + rng() * 0.2); // sits partly embedded, not floating on the line
    const color = PEBBLE_COLORS[i % PEBBLE_COLORS.length];
    // A river pebble is a flattened oval, not a ball — wider than tall, and
    // half sunk. Shadow first, then the stone, a lit cap, and its keyline.
    const rx = r * (1.15 + rng() * 0.35);
    const ry = r * (0.72 + rng() * 0.16);
    const stone = ellipsePath(cx, cy, rx, ry);
    nodes.push(
      {
        kind: "path",
        d: ellipsePath(cx + rx * 0.12, cy + ry * 0.75, rx * 1.15, ry * 0.42),
        paint: solid("#000000", 0.2),
      },
      { kind: "path", d: stone, paint: solid(color) },
      {
        kind: "path",
        d: ellipsePath(cx - rx * 0.18, cy - ry * 0.3, rx * 0.68, ry * 0.52),
        clip: stone,
        paint: solid(PEBBLE_HIGHLIGHT),
      },
      keyline(stone, ink(color), LINE * 0.75),
    );
    minX = Math.min(minX, cx - rx * 1.3);
    maxX = Math.max(maxX, cx + rx * 1.3);
    maxR = Math.max(maxR, r);
  }

  return {
    nodes,
    bbox: { x: minX, y: -maxR * 1.6, width: maxX - minX, height: maxR * 2.4 },
    anchors: [],
    swayHeight: 0,
  };
};
