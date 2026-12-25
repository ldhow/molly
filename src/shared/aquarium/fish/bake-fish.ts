// Composes `anatomy.ts` (body geometry) + `fins.ts` (fin membranes) +
// `pigment.ts` (ported palette/pattern/shimmer/scales) into one drawable
// fish, and bakes it to a single texture.
//
// Draw order is the "buried root" trick real fish-art pipelines use (see
// `render-spec.ts`'s `pushFin`, the reference this ports): fins that attach
// BEHIND the body draw first, at low alpha where they're a depth cue (the
// far pectoral, far pelvic) or full alpha where they're not (dorsal, anal,
// near pelvic, caudal) — then the OPAQUE body skin fill draws over all of
// them, burying every root, so the seam between "fin" and "body" never
// shows. Only the near pectoral draws AFTER the skin, since a real pectoral
// sits on top of the flank, not behind it.
//
// Still ONE image per (traits, stage): the spine warp in `spine.ts` /
// `core/sksl/warp.ts` animates the whole baked texture — fins included — as
// one piece, which is what makes "fins are separate shapes" and "the fish
// bends as one organism" compatible instead of contradictory.

import { bakeBytes, bakeNodes, densityAwareDpr, type BakedArt } from "@/shared/aquarium/core/bake";
import {
  inflateBox,
  unionBox,
  type Box,
  type Node,
  type Paint,
  type XY,
} from "@/shared/aquarium/core/ir";
import { lerp, seededKey } from "@/shared/aquarium/core/pigment-toolkit";
import type { SkiaApi } from "@/shared/aquarium/core/skia-types";
import { getColorDef } from "@/shared/fish/catalog";
import type { ColorDef, FishTraits, LifeStage } from "@/shared/fish/types";
import { contrastRatio, darken, mix, parseHex, rgba } from "@/shared/lib/color";
import { makeRng } from "@/shared/lib/rng";

import { buildFishAnatomy, type FishAnatomy, type FishFins } from "./anatomy";
import { EYE_RADIUS, eyeNodes, eyeStyleFor, type EyeStyleId } from "./eyes";
import type { FinShape } from "./fins";
import { finInkNodes } from "./ink";
import { aquariumColorDef } from "./pattern-defs";
import {
  materialFor,
  patternPrimitives,
  scalePrimitives,
  shimmerPrimitive,
  sparklePrimitives,
  type PigmentGeom,
} from "./pigment";
import { glow, lineOn, shade, vividPalette } from "./tone";

const mixHex = (a: string, b: string, t: number) => mix(a, parseHex(b) ?? [0, 0, 0], t);

/** Vertical squish per life stage — same values the old renderer uses. */
export const STAGE_SQUISH: Record<LifeStage, number> = {
  egg: 1,
  fry: 0.72,
  juvenile: 0.88,
  adult: 1,
};

type FinKey = keyof FishFins;

/**
 * Per-fin alpha multiplier by life stage — how "grown in" each fin is.
 * `fry` has none at all (a fry is a featureless blob with a nub of a tail);
 * `juvenile` has every fin but dimmer than its adult value; `adult`'s `1`
 * multipliers make `fin(...)`'s output identical to the pre-stage code path,
 * which matters because the tank screen and post-session result sheet both
 * hardcode `stage: "adult"` and must not visually change. `egg` is unused —
 * it never reaches `buildFishAquariumSpec` at all, see `bakeFish`.
 */
const STAGE_FIN_ALPHA: Record<LifeStage, Record<FinKey, number>> = {
  egg: {
    dorsal: 0,
    anal: 0,
    pelvicNear: 0,
    pelvicFar: 0,
    pectoralNear: 0,
    pectoralFar: 0,
    caudal: 0,
  },
  fry: {
    dorsal: 0,
    anal: 0,
    pelvicNear: 0,
    pelvicFar: 0,
    pectoralNear: 0,
    pectoralFar: 0,
    caudal: 0.65,
  },
  juvenile: {
    dorsal: 0.8,
    anal: 0.78,
    pelvicNear: 0.78,
    pelvicFar: 0.6,
    pectoralNear: 0.8,
    pectoralFar: 0.6,
    caudal: 0.9,
  },
  adult: {
    dorsal: 1,
    anal: 1,
    pelvicNear: 1,
    pelvicFar: 1,
    pectoralNear: 1,
    pectoralFar: 1,
    caudal: 1,
  },
};

/**
 * Opacity of the pattern/scale/shimmer/sparkle detail group by life stage —
 * "how developed is this fish's colouring." `1` (adult) pushes those nodes
 * unwrapped, byte-identical to the pre-stage code path; `0` (fry) skips
 * building them at all.
 */
const STAGE_DETAIL_OPACITY: Record<LifeStage, number> = {
  egg: 0,
  fry: 0,
  juvenile: 0.5,
  adult: 1,
};

const BOUNDS_PAD = 22;
const F = (n: number) => n.toFixed(1);

export interface FishAquariumSpec {
  nodes: Node[];
  bounds: Box;
  anatomy: FishAnatomy;
}

interface FinLook {
  fill: Paint;
  /** Drawn on the membrane, under the rays: skin running onto the tail, fin markings. */
  markings?: Node[];
  rayColor: string;
  edgeColor: string;
  /** Path to ink. The caudal passes its bridged rim so its root edge is never outlined. */
  strokeD: string;
}

/**
 * One fin as a translucent membrane: a fill that thins toward the margin,
 * soft shade beside every ray so the webbing looks pleated, fine rays forking
 * at the edge, a denser margin band, and a thin ink line. `isolate` matters:
 * the multiply and screen passes must act on the fin, not the water behind it.
 */
function finMembraneNodes(fin: FinShape, look: FinLook): Node {
  const { fill, markings = [], rayColor, edgeColor, strokeD } = look;
  // Merged into one path each: same pixels, a fraction of the draws.
  const rays = fin.rays.join(" ");
  const branches = fin.branches.join(" ");
  const children: Node[] = [
    { kind: "path", d: fin.d, paint: fill },
    ...markings,
    {
      kind: "path",
      d: rays,
      paint: { type: "solid", color: rayColor, opacity: fin.rayAlpha * 0.36 },
      stroke: { width: 1.9 },
      blur: 0.7,
    },
    {
      kind: "path",
      d: rays,
      paint: { type: "solid", color: rayColor, opacity: fin.rayAlpha },
      stroke: { width: 0.6 },
    },
    {
      kind: "path",
      d: branches,
      paint: { type: "solid", color: rayColor, opacity: fin.rayAlpha * 0.75 },
      stroke: { width: 0.42 },
    },
    // Light passing through the middle of the membrane.
    {
      kind: "path",
      d: fin.d,
      blend: "screen",
      paint: {
        type: "linear",
        from: fin.gradFrom,
        to: fin.gradTo,
        stops: [
          { offset: 0.1, color: "rgba(255,255,255,0)" },
          { offset: 0.5, color: "rgba(255,255,255,0.16)" },
          { offset: 0.85, color: "rgba(255,255,255,0)" },
        ],
      },
    },
    {
      kind: "path",
      d: fin.rimD,
      paint: { type: "solid", color: edgeColor, opacity: 0.4 },
      stroke: { width: 3.2 },
      blur: 1.1,
    },
  ];
  return {
    kind: "group",
    opacity: Math.min(1, fin.alpha),
    isolate: true,
    children: [
      { kind: "group", children, clip: fin.d, isolate: true },
      {
        kind: "path",
        d: strokeD,
        paint: { type: "solid", color: edgeColor, opacity: 0.78 },
        stroke: { width: 0.95 },
      },
    ],
  };
}

/** Rows of soft dots between the rays — the spangled fins of a dalmatian or gold-dust molly. */
function finSpots(fin: FinShape, color: string, seedKey: string, density: number): Node[] {
  const rng = makeRng(seedKey);
  let d = "";
  for (const s of [0.3, 0.48, 0.66, 0.82]) {
    for (let t = 0.08; t < 0.95; t += 0.1) {
      if (rng() > density) continue;
      const c = fin.at(t + (rng() - 0.5) * 0.05, s + (rng() - 0.5) * 0.08);
      const r = lerp(0.7, 1.7, rng());
      d += ellipsePathD(c.x, c.y, r * 1.25, r, 2) + " ";
    }
  }
  return d ? [{ kind: "path", d, paint: { type: "solid", color, opacity: 0.68 }, blur: 0.35 }] : [];
}

function finsBbox(fins: FishFins): Box {
  return Object.values(fins).reduce<Box | null>(
    (b, fin) => (b ? unionBox(b, fin.bbox) : fin.bbox),
    null,
  )!;
}

export function buildFishAquariumSpec(
  traits: FishTraits,
  def: ColorDef,
  stage: LifeStage = "adult",
  /**
   * Forces one eye style instead of the seed-derived one. TOOLING ONLY —
   * `scripts/aquarium-preview.ts` uses it to lay out one cell per style. It
   * is deliberately NOT part of `fishBakeKey`, so the app must never pass
   * it: two fish differing only by an override would collide in the cache.
   */
  eyeStyle?: EyeStyleId,
): FishAquariumSpec {
  const anatomy = buildFishAnatomy(traits);
  const { landmarks, outlineD, fins } = anatomy;
  const aquaDef = aquariumColorDef(def);
  const material = materialFor(def.rarity.tier);
  const seed = traits.patternSeed ?? 0;
  const p = vividPalette(aquaDef.palette);
  const outlineColor = shade(p.back, 0.62);

  const pigmentGeom: PigmentGeom = {
    d: outlineD,
    x0: landmarks.x0,
    length: landmarks.length,
    topAt: anatomy.baseTop,
    bottomAt: anatomy.baseBottom,
    nose: landmarks.nose,
    backPeak: landmarks.backPeak,
    bellyLow: landmarks.bellyLow,
    peduncleTop: landmarks.peduncleTop,
    halfHeight: landmarks.halfHeight,
  };
  const H = landmarks.halfHeight;
  const xAt = (u: number) => landmarks.x0 + u * landmarks.length;
  /** Body-relative point: `v` runs 0 (back) to 1 (belly) at `u`. */
  const at = (u: number, v: number): XY => {
    const cu = Math.max(0, Math.min(1, u));
    return { x: xAt(u), y: lerp(-anatomy.baseTop(cu), anatomy.baseBottom(cu), v) };
  };
  /**
   * A band following the body's own contour. All body lighting is built from
   * these: light and shade that run along the back and belly describe a round
   * body, where gradients placed in screen space sit on it like stickers.
   */
  const contour = (u0: number, u1: number, v0: number, v1: number, taper = false): string => {
    const STEPS = 28;
    const mid = (v0 + v1) / 2;
    const width = (t: number) => (taper ? Math.sqrt(Math.sin(Math.PI * t)) : 1);
    const upper: XY[] = [];
    const lower: XY[] = [];
    for (let i = 0; i <= STEPS; i++) {
      const t = i / STEPS;
      const u = lerp(u0, u1, t);
      upper.push(at(u, mid + (v0 - mid) * width(t)));
      lower.push(at(u, mid + (v1 - mid) * width(t)));
    }
    return (
      [...upper, ...lower.reverse()]
        .map((q, i) => `${i ? "L" : "M"} ${q.x.toFixed(2)} ${q.y.toFixed(2)}`)
        .join(" ") + " Z"
    );
  };

  const finAlphaMul = STAGE_FIN_ALPHA[stage];
  const detailOpacity = STAGE_DETAIL_OPACITY[stage];
  const rayColor = lineOn(p.fin, 0.55);
  const finEdge = shade(p.fin, 0.55);

  const pattern = aquaDef.pattern;
  const spotColor =
    pattern.type === "speckle" || (pattern.type === "spots" && pattern.onFins)
      ? pattern.color
      : null;
  const markingsFor = (f: FinShape, key: FinKey): Node[] => {
    if (pattern.type === "ink") {
      const ink = key === "dorsal" ? pattern.dorsal : key === "caudal" ? pattern.caudal : undefined;
      if (!ink || detailOpacity < 1) return [];
      return finInkNodes(f, ink, seededKey(`fin-ink-${key}-${def.id}`, seed));
    }
    if (!spotColor || detailOpacity < 1) return [];
    // Dark dots vanish on a dark fin; use the body colour there instead.
    const color = contrastRatio(spotColor, p.fin) < 1.6 ? p.mid : spotColor;
    return finSpots(f, color, seededKey(`fin-${key}-${def.id}`, seed), 0.42);
  };

  const finFill = (f: FinShape, root: string): Paint => ({
    type: "linear",
    from: f.gradFrom,
    to: f.gradTo,
    stops: [
      { offset: 0, color: rgba(root, 0.98) },
      { offset: 0.3, color: rgba(p.fin, 0.93) },
      { offset: 0.7, color: rgba(p.fin, 0.8) },
      { offset: 1, color: rgba(glow(p.fin, 0.16), 0.4 + material.finTrail * 0.36) },
    ],
  });
  // `null` when the fin hasn't grown in yet at this stage.
  const fin = (key: Exclude<FinKey, "caudal">, spotted = false): Node | null => {
    const mul = finAlphaMul[key];
    if (mul <= 0) return null;
    const f = { ...fins[key], alpha: fins[key].alpha * mul };
    return finMembraneNodes(f, {
      fill: finFill(f, shade(p.fin, 0.22)),
      markings: spotted ? markingsFor(f, key) : [],
      rayColor,
      edgeColor: finEdge,
      strokeD: key === "pectoralNear" ? f.rimD : f.d,
    });
  };

  const skinGradient = (alpha: number): Paint => ({
    type: "linear",
    from: landmarks.peduncleTop,
    to: { x: landmarks.peduncleTop.x, y: landmarks.peduncleBottom.y },
    stops: [
      { offset: 0, color: rgba(p.back, alpha) },
      { offset: 0.5, color: rgba(p.mid, alpha) },
      { offset: 1, color: rgba(glow(p.mid, 0.12), alpha) },
    ],
  });

  const nodes: Node[] = [];
  const pushIf = (target: Node[], node: Node | null) => {
    if (node) target.push(node);
  };
  const pushStaged = (target: Node[], children: Node[]) => {
    if (!children.length) return;
    if (detailOpacity >= 1) target.push(...children);
    else target.push({ kind: "group", children, opacity: detailOpacity, isolate: true });
  };

  // Behind the body, buried at the root by the opaque skin drawn next.
  pushIf(nodes, fin("pectoralFar"));
  pushIf(nodes, fin("pelvicFar"));
  if (finAlphaMul.caudal > 0) {
    const f = { ...fins.caudal, alpha: fins.caudal.alpha * finAlphaMul.caudal };
    // Skin colour bleeding along the rays, in two reaches, so the body fades
    // into the tail instead of ending at it.
    const bleed = (reach: number): string => {
      let d = "";
      for (let i = 0; i < 9; i++) {
        const t = i / 8;
        const s = reach * (i % 2 ? 0.8 : 1);
        const a = f.at(Math.max(0, t - 0.05), 0);
        const b = f.at(Math.min(1, t + 0.05), 0);
        const e = f.at(t, s);
        d += `M ${F(a.x - 3)} ${F(a.y - 1)} L ${F(e.x)} ${F(e.y)} L ${F(b.x - 3)} ${F(b.y + 1)} Z `;
      }
      return d;
    };
    nodes.push(
      finMembraneNodes(f, {
        fill: finFill(f, mixHex(p.mid, p.fin, 0.35)),
        markings: [
          { kind: "path", d: bleed(0.62), paint: skinGradient(0.5), blur: 2.4 },
          { kind: "path", d: bleed(0.36), paint: skinGradient(1), blur: 1.8 },
          ...markingsFor(f, "caudal"),
        ],
        rayColor,
        edgeColor: finEdge,
        strokeD: anatomy.caudalStrokeD,
      }),
    );
  }
  pushIf(nodes, fin("dorsal", true));
  pushIf(nodes, fin("anal"));
  pushIf(nodes, fin("pelvicNear"));

  // --- Skin: counter-shading, pattern, scales. ---
  const skin: Node[] = [
    { kind: "path", d: outlineD, paint: { type: "solid", color: p.mid } },
    {
      kind: "path",
      d: contour(-0.1, 1.08, -0.2, 0.26),
      paint: { type: "solid", color: p.back },
      blur: H * 0.17,
    },
    {
      kind: "path",
      d: contour(-0.1, 1.08, 0.74, 1.2),
      paint: { type: "solid", color: p.belly },
      blur: H * 0.17,
    },
    // A warm, saturated flush through the middle of the flank.
    {
      kind: "path",
      d: contour(0.2, 0.98, 0.34, 0.6, true),
      paint: { type: "solid", color: glow(p.mid, 0.3), opacity: 0.5 },
      blur: H * 0.14,
    },
  ];
  const shimmer =
    detailOpacity > 0 && def.shimmer
      ? shimmerPrimitive(def.shimmer, pigmentGeom, material, seed)
      : null;
  if (detailOpacity > 0) {
    pushStaged(skin, [
      ...patternPrimitives(def.id, pattern, pigmentGeom, material, seed),
      ...(shimmer ? [shimmer.base] : []),
      ...scalePrimitives(def, pigmentGeom, material, outlineD, seed),
    ]);
  }

  // --- Form: one overhead light, slightly toward the nose. ---
  const deepTone = shade(p.back, 0.8);
  skin.push(
    // Core shadow under the belly, wrapping up toward the tail.
    {
      kind: "path",
      d: contour(-0.05, 1.08, 0.84, 1.2),
      blend: "multiply",
      paint: { type: "solid", color: deepTone, opacity: 0.42 },
      blur: H * 0.16,
    },
    // The very top edge turns away from the viewer too.
    {
      kind: "path",
      d: contour(-0.05, 1.08, -0.2, 0.05),
      blend: "multiply",
      paint: { type: "solid", color: deepTone, opacity: 0.34 },
      blur: H * 0.09,
    },
    // Broad sheen along the shoulder, then a tight wet highlight inside it.
    {
      kind: "path",
      d: contour(0.1, 0.94, 0.12, 0.31, true),
      blend: "screen",
      paint: {
        type: "solid",
        color: glow(p.mid, 0.7),
        opacity: Math.min(0.62, 0.3 + material.gloss * 0.55),
      },
      blur: H * 0.1,
    },
    {
      kind: "path",
      d: contour(0.29, 0.66, 0.155, 0.215, true),
      blend: "screen",
      paint: {
        type: "solid",
        color: "#ffffff",
        opacity: Math.min(0.85, 0.42 + material.gloss * 0.8),
      },
      blur: 0.9,
    },
    // Cool light bounced up from the water onto the belly's edge.
    {
      kind: "path",
      d: contour(0.16, 0.92, 0.92, 0.985, true),
      blend: "screen",
      paint: { type: "solid", color: "#a9e6ee", opacity: 0.16 + material.rim * 0.16 },
      blur: 1.3,
    },
  );
  // Contact shade where fins leave the body.
  for (const f of [fins.dorsal, fins.anal, fins.pelvicNear]) {
    const side = f.gradTo.y < f.gradFrom.y ? -1 : 1;
    skin.push({
      kind: "circle",
      cx: f.gradFrom.x,
      cy: f.gradFrom.y + side * 5,
      r: H * 0.2,
      blend: "multiply",
      blur: H * 0.13,
      paint: { type: "solid", color: deepTone, opacity: 0.22 },
    });
  }

  // --- Head. ---
  // The gill cover's free edge: one curve from nape to throat, a cast shadow
  // behind it and a lit lip in front.
  const gillD = (shift: number): string => {
    const a = at(0.235 + shift, 0.17);
    const b = at(0.3 + shift, 0.42);
    const c = at(0.285 + shift, 0.72);
    const e = at(0.205 + shift, 0.9);
    return `M ${F(a.x)} ${F(a.y)} C ${F(b.x)} ${F(b.y)} ${F(c.x)} ${F(c.y)} ${F(e.x)} ${F(e.y)}`;
  };
  const cheek = at(0.21, 0.56);
  skin.push(
    {
      kind: "circle",
      cx: cheek.x,
      cy: cheek.y,
      r: H * 0.36,
      blend: "screen",
      paint: {
        type: "radial",
        center: cheek,
        radius: H * 0.36,
        stops: [
          { offset: 0, color: rgba(glow(p.mid, 0.6), 0.4) },
          { offset: 1, color: rgba(glow(p.mid, 0.6), 0) },
        ],
      },
    },
    {
      kind: "path",
      d: gillD(0.016),
      blend: "multiply",
      paint: { type: "solid", color: deepTone, opacity: 0.55 },
      stroke: { width: 2.8 },
      blur: 1.3,
    },
    {
      kind: "path",
      d: gillD(0),
      paint: { type: "solid", color: outlineColor, opacity: 0.62 },
      stroke: { width: 0.9 },
    },
    {
      kind: "path",
      d: gillD(-0.013),
      blend: "screen",
      paint: { type: "solid", color: glow(p.mid, 0.8), opacity: 0.45 },
      stroke: { width: 1 },
      blur: 0.4,
    },
    // Blush.
    {
      kind: "circle",
      cx: at(0.17, 0.66).x,
      cy: at(0.17, 0.66).y,
      r: 4.6,
      blur: 2,
      paint: { type: "solid", color: "#ff7a86", opacity: 0.17 },
    },
  );
  nodes.push({ kind: "group", children: skin, isolate: true, clip: outlineD });

  // Ink line. Body and tail are stroked separately so each is outlined in its
  // own colour — a gold body with black fins needs two inks.
  nodes.push({
    kind: "path",
    d: anatomy.bodyStrokeD,
    paint: { type: "solid", color: outlineColor, opacity: 0.86 },
    stroke: { width: 1.25 },
  });
  // Rim light just inside the back.
  nodes.push({
    kind: "path",
    d: contour(0.14, 0.97, 0.028, 0.06, true),
    blend: "screen",
    paint: { type: "solid", color: glow(p.mid, 0.85), opacity: 0.22 + material.rim * 0.5 },
    blur: 0.6,
    clip: outlineD,
  });
  pushStaged(nodes, [
    ...(shimmer?.accents ?? []),
    ...(detailOpacity > 0 ? sparklePrimitives(pigmentGeom, def.rarity.tier, seed) : []),
  ]);

  // The near pectoral lies on the flank, so it draws over the skin and drops
  // a shadow on it.
  if (finAlphaMul.pectoralNear > 0) {
    nodes.push({
      kind: "group",
      clip: outlineD,
      children: [
        {
          kind: "group",
          transform: { translateX: 1, translateY: 2.2 },
          children: [
            {
              kind: "path",
              d: fins.pectoralNear.d,
              paint: { type: "solid", color: deepTone, opacity: 0.3 },
              blur: 1.6,
            },
          ],
        },
      ],
    });
  }
  pushIf(nodes, fin("pectoralNear"));

  // Mouth: small, upturned, with a lit lower lip.
  const lip = at(0, 0.4);
  const corner = at(0.062, 0.53);
  const mouthD = (dy: number) =>
    `M ${F(lip.x - 3.4)} ${F(lip.y + dy)} Q ${F(lip.x + 1.5)} ${F(lip.y + 2.4 + dy)} ${F(corner.x)} ${F(corner.y + dy)}`;
  nodes.push(
    {
      kind: "path",
      d: mouthD(1.3),
      blend: "screen",
      paint: { type: "solid", color: glow(p.mid, 0.7), opacity: 0.5 },
      stroke: { width: 1.1 },
      blur: 0.3,
      clip: outlineD,
    },
    {
      kind: "path",
      d: mouthD(0),
      paint: { type: "solid", color: shade(outlineColor, 0.4), opacity: 0.85 },
      stroke: { width: 1 },
      clip: outlineD,
    },
    {
      kind: "circle",
      cx: at(0.05, 0.2).x,
      cy: at(0.05, 0.2).y,
      r: 0.6,
      paint: { type: "solid", color: outlineColor, opacity: 0.6 },
    },
  );

  // Eye. Position tracks the head; radius is authored — see `eyes.ts`.
  nodes.push(
    ...eyeNodes(eyeStyle ?? eyeStyleFor(def.id, seed), {
      center: at(0.135, 0.36),
      r: EYE_RADIUS,
      outlineColor,
      irisColor: p.fin,
      skinColor: p.back,
    }),
  );

  const bounds = inflateBox(unionBox(landmarks.bbox, finsBbox(fins)), BOUNDS_PAD);

  return { nodes, bounds, anatomy };
}

/** Flat single-colour fill for locked Fishdex entries — mirrors the legacy renderer's `SILHOUETTE_COLOR`. */
export const SILHOUETTE_COLOR = "#0a1b29";

/**
 * A flat, colour-blind silhouette of the fish's real shape (body + every
 * fin — no pigment, pattern, or face) for Fishdex entries the player hasn't
 * unlocked yet: recognisable as "a fish" without revealing which colour it
 * actually is. Deliberately reuses `buildFishAnatomy` (real body/tail/dorsal
 * shape) rather than a generic placeholder blob, and `fishSilhouetteBakeKey`
 * deliberately excludes `color`/`patternSeed` — every locked colour that
 * shares a body/tail/dorsal combo shares one cached bake.
 */
export function buildFishSilhouetteSpec(traits: FishTraits): { nodes: Node[]; bounds: Box } {
  const { landmarks, outlineD, fins } = buildFishAnatomy(traits);
  const flatFill: Paint = { type: "solid", color: SILHOUETTE_COLOR };
  const nodes: Node[] = [
    ...Object.values(fins).map((fin): Node => ({ kind: "path", d: fin.d, paint: flatFill })),
    { kind: "path", d: outlineD, paint: flatFill },
  ];
  const bounds = inflateBox(unionBox(landmarks.bbox, finsBbox(fins)), BOUNDS_PAD);
  return { nodes, bounds };
}

export function fishSilhouetteBakeKey(traits: FishTraits): string {
  return `${traits.body}|${traits.tail}|${traits.dorsal}|silhouette`;
}

export function bakeFishSilhouette(
  Skia: SkiaApi,
  traits: FishTraits,
  dpr: number,
): BakedArt | null {
  const { nodes, bounds } = buildFishSilhouetteSpec(traits);
  return bakeNodes(Skia, nodes, bounds, dpr);
}

const EGG_RX = 17;
const EGG_RY = 21;

/** Standard 4-cubic circle-to-ellipse Bezier approximation. */
function ellipsePathD(cx: number, cy: number, rx: number, ry: number, digits = 1): string {
  const F = (n: number) => n.toFixed(digits);
  const k = 0.5522847498;
  const ox = rx * k;
  const oy = ry * k;
  return (
    `M ${F(cx - rx)} ${F(cy)} ` +
    `C ${F(cx - rx)} ${F(cy - oy)} ${F(cx - ox)} ${F(cy - ry)} ${F(cx)} ${F(cy - ry)} ` +
    `C ${F(cx + ox)} ${F(cy - ry)} ${F(cx + rx)} ${F(cy - oy)} ${F(cx + rx)} ${F(cy)} ` +
    `C ${F(cx + rx)} ${F(cy + oy)} ${F(cx + ox)} ${F(cy + ry)} ${F(cx)} ${F(cy + ry)} ` +
    `C ${F(cx - ox)} ${F(cy + ry)} ${F(cx - rx)} ${F(cy + oy)} ${F(cx - rx)} ${F(cy)} Z`
  );
}

/**
 * The `egg` stage bypass — a plain yellow oval, independent of `traits`
 * (what colour it hatches into stays a surprise): no eyes, no fins, no
 * pattern, and no dependency on `buildFishAnatomy`/`fins.ts` at all.
 */
export function buildEggAquariumSpec(): { nodes: Node[]; bounds: Box } {
  const eggD = ellipsePathD(0, 0, EGG_RX, EGG_RY);
  const shellOutline = darken("#f6c945", 0.5);

  const nodes: Node[] = [
    {
      kind: "path",
      d: eggD,
      paint: {
        type: "linear",
        from: { x: 0, y: -EGG_RY },
        to: { x: 0, y: EGG_RY },
        stops: [
          { offset: 0, color: "#fde79a" },
          { offset: 0.5, color: "#f6c945" },
          { offset: 1, color: "#dba213" },
        ],
      },
    },
    // Grounding shadow — same soft occlusion-crescent trick the body uses.
    {
      kind: "circle",
      cx: 0,
      cy: EGG_RY * 0.55,
      r: EGG_RY * 0.7,
      blend: "multiply",
      blur: EGG_RY * 0.25,
      clip: eggD,
      paint: { type: "solid", color: rgba(shellOutline, 0.3) },
    },
    // Glossy highlight — a wet shell reads as reflective, not matte.
    {
      kind: "path",
      d: eggD,
      blend: "screen",
      blur: 1.5,
      clip: eggD,
      paint: {
        type: "radial",
        center: { x: -EGG_RX * 0.35, y: -EGG_RY * 0.5 },
        radius: EGG_RX * 0.55,
        scale: { x: 1, y: 1.3 },
        stops: [
          { offset: 0, color: "rgba(255,255,255,0.85)" },
          { offset: 0.6, color: "rgba(255,255,255,0.25)" },
          { offset: 1, color: "rgba(255,255,255,0)" },
        ],
      },
    },
    // Shell keyline.
    {
      kind: "path",
      d: eggD,
      paint: { type: "solid", color: shellOutline, opacity: 0.55 },
      stroke: { width: 1.4 },
      blur: 0.2,
    },
  ];

  const bounds = inflateBox(
    { x: -EGG_RX, y: -EGG_RY, width: EGG_RX * 2, height: EGG_RY * 2 },
    BOUNDS_PAD,
  );
  return { nodes, bounds };
}

/** `(traits, stage)` -> a cache key stable across renders, per the React Compiler note in the plan. */
export function fishBakeKey(traits: FishTraits, stage: LifeStage): string {
  return `${traits.color}|${traits.body}|${traits.tail}|${traits.dorsal}|${traits.patternSeed ?? 0}|${stage}`;
}

export function bakeFish(
  Skia: SkiaApi,
  traits: FishTraits,
  stage: LifeStage,
  dpr: number,
  /** Tooling-only eye-style override — see `buildFishAquariumSpec`. */
  eyeStyle?: EyeStyleId,
): BakedArt | null {
  if (stage === "egg") {
    const { nodes, bounds } = buildEggAquariumSpec();
    return bakeNodes(Skia, nodes, bounds, dpr, STAGE_SQUISH.egg);
  }
  const def = getColorDef(traits.color);
  const { nodes, bounds } = buildFishAquariumSpec(traits, def, stage, eyeStyle);
  return bakeNodes(Skia, nodes, bounds, dpr, STAGE_SQUISH[stage]);
}

export { densityAwareDpr, bakeBytes };
