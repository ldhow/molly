// Stone sitting on the substrate. Local space: origin at the base CENTER
// (bottom edge on y=0), extending upward (-y).
//
// Two species share this body, differing only by design profile — the same
// arrangement `plants.ts` uses for stemBush/rotala:
//
// - `seiryuStone`: wide, low, sharply angular — an aquascaping accent stone,
//   read at mid distance.
// - `boulder`: tall, broad and much rounder, for the far/back background
//   mass. It is NOT a scaled-up seiryuStone: that species is ~1.5:1
//   wide-to-tall, so scaling it to background size gives a slab spanning the
//   canvas rather than something you could stand behind. Aspect had to
//   change, which is what makes it a separate profile instead of a bigger
//   `scale` in the theme.
//
// How the stone is drawn — a CHISELLED BLOCK, in flat tones:
//
//   The silhouette's upper edge is bevelled inward to a second, smaller ring.
//   The band between the two rings is cut into facets, and each facet takes
//   ONE flat tone from the angle its outer edge makes with the scene light:
//   up-and-left catches it, right-and-down falls away. The area inside the
//   inner ring is the stone's front face, split into two or three planes.
//
//   That is the whole lighting model, and it is deliberately not a gradient.
//   The previous version filled the silhouette with one grey and laid a
//   multiply gradient over it, which at decor size averaged to a single flat
//   mid-tone — a grey cardboard cut-out. Hard-edged planes are what make a
//   rock look like it has corners.

import type { Node, XY } from "@/shared/aquarium/core/ir";
import { unionBox } from "@/shared/aquarium/core/ir";
import { DEFAULT_SCENE_DESIGN } from "@/shared/aquarium/scene/scene-design";
import type { Generator } from "@/shared/aquarium/scene/types";
import { mix, parseHex } from "@/shared/lib/color";
import { makeRng } from "@/shared/lib/rng";

import { contactShadow } from "./ground";
import {
  glow,
  ink,
  keyline,
  LINE,
  polygonPath,
  roundedPolygonPath,
  shade,
  solid,
  tuft,
} from "./style";

const CONTACT = DEFAULT_SCENE_DESIGN.contact;
const LIGHT = DEFAULT_SCENE_DESIGN.lighting;

const F = (n: number) => n.toFixed(1);

type StoneDesign = (typeof DEFAULT_SCENE_DESIGN.species)["seiryuStone"];

const toward = (from: string, to: string, t: number) => mix(from, parseHex(to) ?? [0, 0, 0], t);

const generateStone =
  (pick: () => StoneDesign, rngKey: string): Generator =>
  ({ seed, scale }) => {
    // Read at call time — see anubias.ts's identical note on why.
    const DESIGN = pick();
    const DARK = DESIGN.darkColor;
    const MID = DESIGN.midColor;
    const LIGHT_TONE = DESIGN.lightColor;
    const rng = makeRng(`${rngKey}-${seed}`);
    const width = (DESIGN.widthMin + rng() * DESIGN.widthRange) * scale;
    const height = (DESIGN.heightMin + rng() * DESIGN.heightRange) * scale;
    const vertexCount = DESIGN.vertexCountMin + Math.floor(rng() * DESIGN.vertexCountRange);

    // Silhouette: vertices around the upper half of a base-anchored ellipse,
    // each pushed in or out. Sampled at cell CENTRES (`i + 0.5`) so no vertex
    // lands on the base line and doubles up with a base corner.
    const arc: XY[] = [];
    for (let i = 0; i < vertexCount; i++) {
      const t = (i + 0.5) / vertexCount;
      const angle = Math.PI + t * Math.PI;
      const jitter = DESIGN.jitterMin + rng() * DESIGN.jitterRange;
      const rx = (width / 2) * jitter;
      // Shoulders drop faster than a true ellipse, so the stone has a crown
      // and sloping sides rather than a dome.
      const ry = height * jitter * (0.55 + 0.45 * Math.sin(t * Math.PI));
      arc.push({ x: Math.cos(angle) * rx, y: -Math.abs(Math.sin(angle)) * ry });
    }
    const baseL: XY = { x: -width / 2, y: 0 };
    const baseR: XY = { x: width / 2, y: 0 };
    const outline: XY[] = [baseL, ...arc, baseR];
    const last = outline.length - 1;
    const apex = arc.reduce((a, b) => (b.y < a.y ? b : a));
    const stoneHeight = -apex.y;

    // Corner rounding is what separates the two profiles visually: the accent
    // stone keeps near-hard corners, the boulder is water-worn.
    const d = roundedPolygonPath(outline, Math.min(width, stoneHeight) * DESIGN.roundness, [
      0,
      last,
    ]);

    // Inner ring: each arc vertex pulled toward a hub low in the stone. The
    // hub sits right of centre, away from the light, which makes the lit
    // bevels on the upper-left broad and the shaded ones on the right narrow
    // — the stone looks lit from the same side as everything else.
    const hub: XY = { x: width * (0.08 + rng() * 0.1), y: -stoneHeight * 0.3 };
    const inner: XY[] = arc.map((p) => {
      const k = 0.6 + rng() * 0.18;
      return { x: hub.x + (p.x - hub.x) * k, y: hub.y + (p.y - hub.y) * k };
    });
    const ring: XY[] = [baseL, ...inner, baseR];

    const body: Node[] = [{ kind: "path", d, paint: solid(MID) }];

    // Bevel facets. Adjacent edges merge at random so the cuts are uneven —
    // one facet per edge reads as a gear tooth pattern.
    const spokes: number[] = [];
    let i = 0;
    while (i < last) {
      const span = Math.min(last - i, 1 + Math.floor(rng() * DESIGN.facetSpan));
      const j = i + span;
      const a = outline[i];
      const b = outline[j];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      // Outward normal of the facet's chord (outline runs left -> right over the top).
      const nx = (b.y - a.y) / len;
      const ny = -(b.x - a.x) / len;
      const facing = nx * LIGHT.dirX + ny * LIGHT.dirY + (rng() - 0.5) * 0.14;
      const tone =
        facing > 0.72
          ? glow(LIGHT_TONE, 0.2)
          : facing > 0.4
            ? LIGHT_TONE
            : facing > 0.05
              ? toward(MID, LIGHT_TONE, 0.45)
              : facing > -0.3
                ? toward(MID, DARK, 0.35)
                : toward(MID, DARK, 0.8);
      const quad = [...outline.slice(i, j + 1), ...ring.slice(i, j + 1).reverse()];
      body.push({ kind: "path", d: polygonPath(quad), paint: solid(tone) });
      if (i > 0) spokes.push(i);
      i = j;
    }

    // Front face, in two or three vertical planes that step darker toward
    // the side away from the light.
    const cuts = [
      0,
      ...pickCuts(
        rng,
        inner.length,
        DESIGN.facetCountMin + Math.floor(rng() * DESIGN.facetCountRange),
      ),
      inner.length - 1,
    ];
    for (let c = 0; c < cuts.length - 1; c++) {
      const from = cuts[c];
      const to = cuts[c + 1];
      const span = inner.slice(from, to + 1);
      const footL = c === 0 ? baseL : { x: inner[from].x * 0.82, y: 0 };
      const footR = c === cuts.length - 2 ? baseR : { x: inner[to].x * 0.82, y: 0 };
      const t = cuts.length > 2 ? c / (cuts.length - 2) : 0.5;
      body.push({
        kind: "path",
        d: polygonPath([footL, ...span, footR]),
        paint: solid(toward(toward(MID, LIGHT_TONE, 0.3), DARK, t * 0.5)),
      });
    }

    // The stone darkens where it meets the bed — bounce light dies there.
    body.push({
      kind: "path",
      d,
      paint: {
        type: "linear",
        from: { x: 0, y: 0 },
        to: { x: 0, y: -stoneHeight * 0.34 },
        stops: [
          { offset: 0, color: `${shade(DARK, 0.5)}8c` },
          { offset: 1, color: `${shade(DARK, 0.5)}00` },
        ],
      },
    });

    // Edge work: a bright chip line along the lit arris of the bevel, thin
    // dark seams where facets meet.
    const arris = inner.filter((_, k) => inner[k].x < hub.x + width * 0.12);
    if (arris.length > 1) {
      let ad = `M ${F(arris[0].x)} ${F(arris[0].y)}`;
      for (let k = 1; k < arris.length; k++) ad += ` L ${F(arris[k].x)} ${F(arris[k].y)}`;
      body.push({
        kind: "path",
        d: ad,
        paint: solid(DESIGN.seamColor, 0.55),
        stroke: { width: LINE * 0.6 },
      });
    }
    for (const s of spokes) {
      body.push({
        kind: "path",
        d: `M ${F(outline[s].x)} ${F(outline[s].y)} L ${F(ring[s].x)} ${F(ring[s].y)}`,
        paint: solid(ink(MID), 0.4),
        stroke: { width: LINE * 0.5 },
      });
    }

    // Moss on the crown. A pond stone is never bare, and the green ties the
    // hardscape back into the planting instead of leaving it a grey island.
    const moss: Node[] = [];
    const mossR = Math.min(width, stoneHeight) * 0.058;
    // Tufts are strung ALONG the crown's edges, several per edge and each
    // small — one big ball per vertex read as green balloons tied to the rock.
    for (let k = 0; k < arc.length - 1; k++) {
      const a = arc[k];
      const b = arc[k + 1];
      if (Math.min(a.y, b.y) > -stoneHeight * 0.62 || rng() > DESIGN.mossAmount) continue;
      const tufts = 2 + Math.floor(rng() * 3);
      for (let m = 0; m < tufts; m++) {
        const t = (m + rng() * 0.6) / tufts;
        const r = mossR * (0.75 + rng() * 0.6);
        const cx = a.x + (b.x - a.x) * t;
        const cy = a.y + (b.y - a.y) * t + r * 0.25;
        if (cy > -stoneHeight * 0.5) continue;
        moss.push(...tuft(cx, cy, r, DESIGN.mossColor));
      }
    }

    // Stone sits ON the substrate; without the pool a boulder this large
    // reads as a cut-out pasted over the sand more obviously than any plant
    // does, because its base is a hard straight edge.
    const ground = contactShadow(
      width * 0.6 * CONTACT.radiusFactor,
      CONTACT.strength,
      CONTACT.squash,
    );
    const nodes: Node[] = [
      ground.node,
      // Everything interior is clipped to the rounded silhouette, so the
      // straight-edged facets inherit its worn corners.
      { kind: "group", clip: d, children: [...body, ...moss] },
      keyline(d, ink(DARK), LINE * 1.15),
    ];

    return {
      nodes,
      bbox: unionBox(
        { x: -width / 2 - 2, y: apex.y - 2, width: width + 4, height: stoneHeight + 2 },
        ground.box,
      ),
      anchors: [],
      swayHeight: 0,
    };
  };

/** `count` distinct interior indices into a ring of `n` vertices, ascending — where the front face is cut into planes. */
function pickCuts(rng: () => number, n: number, count: number): number[] {
  const picks = new Set<number>();
  for (let tries = 0; tries < count * 4 && picks.size < count && n > 2; tries++) {
    picks.add(1 + Math.floor(rng() * (n - 2)));
  }
  return [...picks].sort((a, b) => a - b);
}

export const generateSeiryuStone = generateStone(
  () => DEFAULT_SCENE_DESIGN.species.seiryuStone,
  "seiryu",
);
export const generateBoulder = generateStone(() => DEFAULT_SCENE_DESIGN.species.boulder, "boulder");
