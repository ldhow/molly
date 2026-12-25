// The fish's eye, as a small set of authored styles.
//
// This used to be one hardcoded block in `bake-fish.ts` — the identical
// sclera/ring/pupil/catchlight on all 16 colours x ~480 trait combinations.
// Two things changed:
//
// 1. Every style is built on `orb`: a metallic iris filling the eye, a large
//    pupil, a bright ring around it. A fish shows no white of the eye, and
//    that white disc was the main reason the old one read as a cartoon dot.
// 2. Which style an individual fish gets is picked deterministically from
//    its own pattern seed (see `eyeStyleFor`), so a tank reads as a group of
//    individuals instead of one fish recoloured N times.
//
// The dark line around the eye is thin on purpose: at tank size a heavy ring
// fuses with the pupil into one black blob.
//
// Radius is an authored constant (`EYE_RADIUS`), never derived from the
// body's own `halfHeight` — the same call `anatomy.ts` makes for fins with
// `FIN_REF_HALF_HEIGHT`. `balloon`'s silhouette is ~33% deeper than
// `standard`'s because it is a rounder shape, not because its features
// should be proportionally bigger. Only the eye's POSITION tracks the body,
// through `bake-fish.ts`'s `xAt(U_EYE)` / `topAt(U_EYE)` landmarks.
//
// Dependency-free: no React/RN/Skia. Runs under plain Node.

import type { Node, XY } from "@/shared/aquarium/core/ir";
import { f, seededKey } from "@/shared/aquarium/core/pigment-toolkit";
import { darken, hexToHsl, lighten, relativeLuminance } from "@/shared/lib/color";
import { makeRng } from "@/shared/lib/rng";

export type EyeStyleId = "classic" | "ringed" | "almond" | "deep" | "hooded";

/** Authored base radius — the value the mascot pass settled on (`r` 4.8 -> 6.6). */
export const EYE_RADIUS = 6.6;

export interface EyeContext {
  /** Eye centre in body-local coordinates, from the head's `u`-fraction landmarks. */
  center: XY;
  /** Base radius; a style may scale modestly off this as part of its character. */
  r: number;
  /** The body's own keyline colour — lids and rims share it so the face reads as one drawing. */
  outlineColor: string;
  /** Iris tint, taken from this fish's own palette so the eye coordinates with the variety. */
  irisColor: string;
  /** Skin around the eye — eyelids are drawn in it, so they read as skin and not ink. */
  skinColor: string;
}

export type EyeStyleFn = (ctx: EyeContext) => Node[];

const PUPIL = "#07090f";
const CATCHLIGHT = "#ffffff";

/** A closed ellipse as a path `d` — the IR has a `circle` node but no ellipse. */
function ellipseD(cx: number, cy: number, rx: number, ry: number): string {
  return (
    `M ${f(cx - rx)} ${f(cy)} ` +
    `a ${f(rx)} ${f(ry)} 0 1 0 ${f(rx * 2)} 0 ` +
    `a ${f(rx)} ${f(ry)} 0 1 0 ${f(-rx * 2)} 0 Z`
  );
}

/**
 * Conditions a palette colour into an iris tint that still separates from
 * the near-black pupil.
 *
 * Raw `palette.fin` is the right hue — it's what ties the eye to the variety
 * — but many varieties have near-black fins (goldDust, black, chocolate), and
 * on those an unconditioned iris merges into the pupil and reads as one
 * oversized dot. That loses precisely the structure this module adds. Dark
 * tints are lifted toward mid; anything already light passes through
 * untouched, so bright varieties keep their exact palette colour.
 */
function irisTone(hex: string): string {
  const dark = relativeLuminance(hex) < 0.12;
  // Near-black fins have no hue to lift: lightening them gives grey, which
  // reads as the white of an eye. Those fish get a molly's natural gold iris.
  if (dark && hexToHsl(hex).s < 0.3) return "#d8a13a";
  const lift = Math.max(0, 0.45 - relativeLuminance(hex) * 2);
  return lift > 0 ? lighten(hex, lift) : hex;
}

interface OrbShape {
  rx: number;
  ry: number;
  /** Pupil radius as a fraction of `ry`. */
  pupil: number;
  /** Brightness of the metallic ring hugging the pupil, 0-1. */
  ring: number;
}

/**
 * One eye, built the way a fish's is: a domed metallic iris filling the whole
 * eye (fish show no white), a big pupil, a bright ring around it, a shadow
 * from the brow above and light pooling at the bottom of the iris.
 */
function orb({ center, outlineColor, irisColor }: EyeContext, shape: OrbShape): Node[] {
  const { x: cx, y: cy } = center;
  const { rx, ry } = shape;
  const iris = irisTone(irisColor);
  const eyeD = ellipseD(cx, cy, rx, ry);
  const pupilR = ry * shape.pupil;
  const scale = { x: rx / ry, y: 1 };
  return [
    // Socket: a soft shadow that seats the eye into the head.
    {
      kind: "path",
      d: ellipseD(cx, cy + 0.4, rx * 1.12, ry * 1.12),
      paint: { type: "solid", color: outlineColor, opacity: 0.5 },
      blur: 1.3,
    },
    {
      kind: "path",
      d: eyeD,
      paint: {
        type: "radial",
        center: { x: cx, y: cy },
        radius: ry,
        scale,
        stops: [
          { offset: 0, color: lighten(iris, 0.35) },
          { offset: 0.7, color: lighten(iris, 0.12) },
          { offset: 1, color: darken(iris, 0.5) },
        ],
      },
    },
    {
      kind: "path",
      d: eyeD,
      blend: "screen",
      clip: eyeD,
      paint: {
        type: "linear",
        from: { x: cx, y: cy },
        to: { x: cx, y: cy + ry },
        stops: [
          { offset: 0, color: "rgba(255,255,255,0)" },
          { offset: 0.85, color: "rgba(255,255,255,0.55)" },
          { offset: 1, color: "rgba(255,255,255,0.1)" },
        ],
      },
    },
    {
      kind: "circle",
      cx,
      cy,
      r: pupilR * 1.13,
      paint: { type: "solid", color: lighten(iris, 0.75), opacity: shape.ring },
      blur: 0.35,
    },
    { kind: "circle", cx, cy, r: pupilR, paint: { type: "solid", color: PUPIL } },
    // Brow shadow across the top of the dome.
    {
      kind: "path",
      d: eyeD,
      clip: eyeD,
      paint: {
        type: "linear",
        from: { x: cx, y: cy - ry },
        to: { x: cx, y: cy },
        stops: [
          { offset: 0, color: "rgba(6,8,20,0.6)" },
          { offset: 1, color: "rgba(6,8,20,0)" },
        ],
      },
    },
    {
      kind: "path",
      d: eyeD,
      paint: { type: "solid", color: darken(outlineColor, 0.35), opacity: 0.9 },
      stroke: { width: 0.95 },
    },
  ];
}

/** A main highlight up-and-forward (toward `LIGHT_DIR`) and a faint one opposite. */
function catchlights({ center }: EyeContext, r: number, strength = 1): Node[] {
  const { x: cx, y: cy } = center;
  return [
    {
      kind: "circle",
      cx: cx - r * 0.28,
      cy: cy - r * 0.32,
      r: r * 0.25,
      paint: { type: "solid", color: CATCHLIGHT, opacity: 0.98 * strength },
    },
    {
      kind: "circle",
      cx: cx + r * 0.26,
      cy: cy + r * 0.3,
      r: r * 0.11,
      paint: { type: "solid", color: CATCHLIGHT, opacity: 0.6 * strength },
    },
  ];
}

/** Upper lid: skin over the top of the eye, down to `drop` (−1 top edge .. 1 bottom edge). */
function lid(
  { center, skinColor, outlineColor }: EyeContext,
  rx: number,
  ry: number,
  drop: number,
): Node[] {
  const { x: cx, y: cy } = center;
  const edgeY = cy + ry * drop;
  const curve = `Q ${f(cx)} ${f(edgeY - ry * 0.45)} ${f(cx + rx * 1.1)} ${f(edgeY + ry * 0.12)}`;
  const start = `${f(cx - rx * 1.1)} ${f(edgeY + ry * 0.12)}`;
  const eyeD = ellipseD(cx, cy, rx * 1.05, ry * 1.05);
  return [
    {
      kind: "path",
      d: `M ${start} ${curve} L ${f(cx + rx * 1.2)} ${f(cy - ry * 1.3)} L ${f(cx - rx * 1.2)} ${f(cy - ry * 1.3)} Z`,
      paint: { type: "solid", color: skinColor },
      clip: eyeD,
    },
    {
      kind: "path",
      d: `M ${start} ${curve}`,
      paint: { type: "solid", color: darken(outlineColor, 0.3), opacity: 0.9 },
      stroke: { width: 1 },
      clip: eyeD,
    },
  ];
}

const classic: EyeStyleFn = (ctx) => [
  ...orb(ctx, { rx: ctx.r, ry: ctx.r, pupil: 0.6, ring: 0.5 }),
  ...catchlights(ctx, ctx.r),
];

/** A bright metallic annulus — the most molly-like of the set. */
const ringed: EyeStyleFn = (ctx) => [
  ...orb(ctx, { rx: ctx.r, ry: ctx.r, pupil: 0.54, ring: 1 }),
  ...catchlights(ctx, ctx.r),
];

const almond: EyeStyleFn = (ctx) => {
  const rx = ctx.r * 1.1;
  const ry = ctx.r * 0.92;
  return [
    ...orb(ctx, { rx, ry, pupil: 0.62, ring: 0.6 }),
    ...lid(ctx, rx, ry, -0.62),
    ...catchlights(ctx, ctx.r * 0.9),
  ];
};

/** Blown-open pupil with only a thin coloured rim — a fish in low light. */
const deep: EyeStyleFn = (ctx) => [
  ...orb(ctx, { rx: ctx.r, ry: ctx.r, pupil: 0.74, ring: 0.4 }),
  ...catchlights(ctx, ctx.r * 1.1),
];

const hooded: EyeStyleFn = (ctx) => [
  ...orb(ctx, { rx: ctx.r, ry: ctx.r, pupil: 0.6, ring: 0.6 }),
  ...lid(ctx, ctx.r, ctx.r, -0.36),
  ...catchlights(
    { ...ctx, center: { x: ctx.center.x, y: ctx.center.y + ctx.r * 0.16 } },
    ctx.r * 0.9,
  ),
];

export const EYE_STYLES: Record<EyeStyleId, EyeStyleFn> = {
  classic,
  ringed,
  almond,
  deep,
  hooded,
};

/** Display order — drives `scripts/aquarium-preview.ts`'s eye grid. */
export const EYE_STYLE_IDS: readonly EyeStyleId[] = [
  "classic",
  "ringed",
  "almond",
  "deep",
  "hooded",
];

/**
 * Which style this individual fish gets.
 *
 * Keyed on `eye-<colorId>` rather than the pattern system's own
 * `pattern-<id>` deliberately: sharing the key would make eye choice a pure
 * function of pattern-variant choice, so the two axes would always vary
 * together instead of independently.
 *
 * `seed` is `FishTraits.patternSeed` — already part of `fishBakeKey`, so the
 * bake cache stays correct with no change there. Callers that omit it (the
 * in-session fish, tooling) fall to bucket 0 and get one stable style.
 */
export function eyeStyleFor(colorId: string, seed: number): EyeStyleId {
  const rng = makeRng(seededKey(`eye-${colorId}`, seed));
  return EYE_STYLE_IDS[Math.floor(rng() * EYE_STYLE_IDS.length)] ?? "classic";
}

export function eyeNodes(style: EyeStyleId, ctx: EyeContext): Node[] {
  return EYE_STYLES[style](ctx);
}
