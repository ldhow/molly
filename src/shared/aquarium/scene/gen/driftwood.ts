// Driftwood (gỗ lũa): a seeded, branching piece of sunken wood — a thick
// trunk rising out of the substrate, two to four limbs forking off it, and a
// couple of roots splayed along the bed. Each limb exposes an anchor near its
// tip so `anubias.ts` can mount onto the wood instead of floating beside it.
//
// Local space: origin at the base (where it meets the substrate), x right,
// y NEGATIVE upward — matches every other generator here.
//
// How it is drawn:
//
//   Every limb is a tapered ribbon that ends BLUNT, capped with a pale disc —
//   the broken end of a branch. The old limbs tapered to a hair, which is how
//   a living twig ends; dead wood snaps, and the stubby pale ends are most of
//   what makes a shape read as driftwood rather than a bare tree.
//
//   All the keylines are stroked first and all the fills laid over them, so
//   the outline only survives around the OUTSIDE of the whole piece. Inking
//   each limb separately drew a line across every fork, and the piece read as
//   sticks glued together.
//
//   Shading is two flat bands inside each limb, offset from its centreline —
//   pale on the side facing the scene light, dark on the other.

import type { Box, Node, XY } from "@/shared/aquarium/core/ir";
import { unionBox } from "@/shared/aquarium/core/ir";
import { DEFAULT_SCENE_DESIGN } from "@/shared/aquarium/scene/scene-design";
import type { Anchor, Generator } from "@/shared/aquarium/scene/types";
import { makeRng } from "@/shared/lib/rng";

import { contactShadow } from "./ground";
import { catmullRomSample, flatBand, offsetSamples, polylinePath, ribbonPath } from "./ribbon";
import { glow, ink, keyline, LINE, shade, solid } from "./style";

const DESIGN = DEFAULT_SCENE_DESIGN.species.driftwood;
const LIGHT = DEFAULT_SCENE_DESIGN.lighting;

interface Limb {
  spine: XY[];
  widthAt: (t: number) => number;
  d: string;
}

function limb(
  rng: () => number,
  origin: XY,
  headingDeg: number,
  length: number,
  baseWidth: number,
  /** Tip width as a fraction of `baseWidth` — never 0: dead wood ends blunt. */
  tipFactor: number,
  segments: number,
  mirror: boolean,
): Limb {
  const spine: XY[] = [origin];
  let angle = headingDeg;
  let pos = origin;
  // Flipping `dx`'s sign (not the heading algebra) mirrors the curve exactly
  // — same rng() sequence, same organic wander, same vertical profile, just
  // reflected — rather than trying to re-derive a mirrored heading and
  // getting a differently-shaped random walk out of the same seed.
  const xSign = mirror ? -1 : 1;
  for (let i = 1; i <= segments; i++) {
    angle += (rng() - 0.5) * DESIGN.wanderDeg; // organic wander, degrees per segment
    const rad = (angle * Math.PI) / 180;
    const step = (length / segments) * (0.85 + rng() * 0.3);
    pos = { x: pos.x + xSign * Math.cos(rad) * step, y: pos.y + Math.sin(rad) * step };
    spine.push(pos);
  }
  const widthAt = (t: number) => baseWidth * (1 - (1 - tipFactor) * Math.pow(t, 0.8));
  return { spine, widthAt, d: ribbonPath(spine, widthAt) };
}

const LIGHT_DIR: XY = { x: LIGHT.dirX, y: LIGHT.dirY };

/** A band of flat tone running the limb's length, clipped to the limb. */
function band(l: Limb, frac: number, widthFrac: number, color: string): Node {
  return {
    kind: "path",
    d: flatBand(l.spine, l.widthAt, frac, widthFrac, LIGHT_DIR),
    clip: l.d,
    paint: solid(color),
  };
}

function limbBody(l: Limb, rng: () => number, scale: number): Node[] {
  const nodes: Node[] = [
    { kind: "path", d: l.d, paint: solid(DESIGN.midColor) },
    band(l, -0.34, 0.42, shade(DESIGN.midColor, 0.34)),
    band(l, 0.3, 0.34, DESIGN.highlightColor),
  ];
  // Grain: a couple of broken dark lines following the limb.
  for (const frac of [-0.06, 0.14]) {
    const a = rng() * 0.3;
    const b = a + 0.3 + rng() * 0.35;
    nodes.push({
      kind: "path",
      d: polylinePath(offsetSamples(l.spine, l.widthAt, frac, LIGHT_DIR, a, Math.min(0.92, b))),
      clip: l.d,
      paint: solid(DESIGN.darkColor, 0.55),
      stroke: { width: LINE * 0.55 },
    });
  }
  // Knots — where a branch once was.
  const count = DESIGN.knotCountMin + Math.floor(rng() * DESIGN.knotCountRange);
  const smooth = catmullRomSample(l.spine);
  for (let k = 0; k < count; k++) {
    const t = 0.2 + rng() * 0.55;
    const p = smooth[Math.round(t * (smooth.length - 1))];
    const r = Math.min(
      (DESIGN.knotRadiusMin + rng() * DESIGN.knotRadiusRange) * scale,
      l.widthAt(t) * 0.24,
    );
    nodes.push(
      { kind: "circle", cx: p.x, cy: p.y, r, paint: solid(DESIGN.knotColor, 0.85) },
      {
        kind: "circle",
        cx: p.x - r * 0.15,
        cy: p.y - r * 0.15,
        r: r * 0.5,
        paint: solid(shade(DESIGN.midColor, 0.2)),
      },
    );
  }
  return nodes;
}

/** The snapped end of a limb: a pale disc with one growth ring. */
function cutEnd(l: Limb): { under: Node; over: Node[]; box: Box } {
  const tip = l.spine[l.spine.length - 1];
  const r = l.widthAt(1) * 0.56;
  const face = glow(DESIGN.highlightColor, 0.38);
  return {
    under: {
      kind: "circle",
      cx: tip.x,
      cy: tip.y,
      r: r + LINE * 0.6,
      paint: solid(ink(DESIGN.darkColor), 0.9),
    },
    over: [
      { kind: "circle", cx: tip.x, cy: tip.y, r, paint: solid(face) },
      {
        kind: "circle",
        cx: tip.x,
        cy: tip.y,
        r: r * 0.5,
        paint: solid(shade(face, 0.3), 0.8),
      },
      { kind: "circle", cx: tip.x, cy: tip.y, r: r * 0.3, paint: solid(face) },
    ],
    box: { x: tip.x - r - 2, y: tip.y - r - 2, width: r * 2 + 4, height: r * 2 + 4 },
  };
}

function limbBox(l: Limb): Box {
  const pad = l.widthAt(0) * 0.6 + 2;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of catmullRomSample(l.spine)) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  return {
    x: minX - pad,
    y: minY - pad,
    width: maxX - minX + pad * 2,
    height: maxY - minY + pad * 2,
  };
}

export const generateDriftwood: Generator = ({ seed, scale, mirror = false }) => {
  const rng = makeRng(`driftwood-${seed}`);
  const height = (DESIGN.heightMin + rng() * DESIGN.heightRange) * scale;
  const baseWidth = (DESIGN.baseWidthMin + rng() * DESIGN.baseWidthRange) * scale;
  const trunkHeading = DESIGN.headingBase + (rng() - 0.5) * DESIGN.headingRange; // mostly upward; `mirror` flips which way it leans
  const trunk = limb(
    rng,
    { x: 0, y: 0 },
    trunkHeading,
    height,
    baseWidth,
    DESIGN.tipFactor,
    DESIGN.trunkSegments,
    mirror,
  );

  const branches: Limb[] = [];
  const anchors: Anchor[] = [];
  const branchCount = DESIGN.branchCountMin + Math.floor(rng() * DESIGN.branchCountRange);
  let side = rng() > 0.5 ? 1 : -1;
  for (let b = 0; b < branchCount; b++) {
    const forkT = DESIGN.forkTMin + rng() * DESIGN.forkTRange;
    const forkIndex = Math.min(
      trunk.spine.length - 1,
      Math.round(forkT * (trunk.spine.length - 1)),
    );
    const forkPoint = trunk.spine[forkIndex];
    // Alternate sides rather than rolling per branch: three limbs that all
    // happen to fork the same way read as a comb, not a tree.
    side = -side;
    const forkHeading = trunkHeading + side * (DESIGN.forkAngleMin + rng() * DESIGN.forkAngleRange);
    const branchLen = height * (DESIGN.branchLenMin + rng() * DESIGN.branchLenRange);
    const branch = limb(
      rng,
      forkPoint,
      forkHeading,
      branchLen,
      trunk.widthAt(forkT) * DESIGN.branchWidthFactor,
      0.5,
      DESIGN.branchSegments,
      mirror,
    );
    branches.push(branch);
    const tip = branch.spine[branch.spine.length - 1];
    const prev = branch.spine[branch.spine.length - 2] ?? forkPoint;
    const outward = (Math.atan2(tip.y - prev.y, tip.x - prev.x) * 180) / Math.PI;
    anchors.push({ x: tip.x, y: tip.y, angleDeg: outward });
  }

  // Roots, splayed along the bed either side of the trunk and dipping just
  // under the substrate line — the piece is wedged into the sand, not stood
  // on it.
  const roots: Limb[] = [];
  for (const heading of [8 + rng() * 14, 172 - rng() * 14]) {
    roots.push(
      limb(
        rng,
        { x: 0, y: -baseWidth * 0.18 },
        heading,
        baseWidth * (1.1 + rng() * 0.7),
        baseWidth * 0.5,
        0.3,
        3,
        mirror,
      ),
    );
  }

  // One anchor low on the trunk too, so anubias can sit at the base like it
  // often does in a real scape, not only on the high branches.
  const lowT = Math.min(
    trunk.spine.length - 1,
    Math.round(DESIGN.lowAnchorT * (trunk.spine.length - 1)),
  );
  anchors.push({
    x: trunk.spine[lowT].x,
    y: trunk.spine[lowT].y,
    angleDeg: DESIGN.lowAnchorAngleBase - rng() * DESIGN.lowAnchorAngleRange,
  });

  const ground = contactShadow(
    baseWidth * DESIGN.contactShadowRadius * 1.6,
    DESIGN.contactShadowStrength,
  );
  // Draw order: roots and branches under the trunk, so every join is hidden
  // inside the thicker limb.
  const limbs = [...roots, ...branches, trunk];
  const ends = [...branches, trunk].map(cutEnd);
  const lineColor = ink(DESIGN.darkColor);
  const drawn: Node[] = [
    // Keylines first, at double weight: the fills below cover the inner half.
    ...limbs.map((l) => keyline(l.d, lineColor, LINE * 2.4, 0.95)),
    ...ends.map((e) => e.under),
    ...limbs.flatMap((l) => limbBody(l, rng, scale)),
    ...ends.flatMap((e) => e.over),
  ];
  // The wood is BURIED, not stood on its end: everything past a slightly
  // bowed line at the bed is cut away, so the square end of the trunk and the
  // tips of the roots disappear into the sand.
  const far = height * 4;
  const bed = baseWidth * 0.1;
  const aboveBed = `M ${-far} ${-far} L ${far} ${-far} L ${far} ${bed} Q 0 ${bed * 2.4} ${-far} ${bed} Z`;
  const nodes: Node[] = [ground.node, { kind: "group", clip: aboveBed, children: drawn }];

  let bbox = ground.box;
  for (const l of limbs) bbox = unionBox(bbox, limbBox(l));
  for (const e of ends) bbox = unionBox(bbox, e.box);

  return { nodes, bbox, anchors, swayHeight: 0 }; // wood doesn't sway
};
