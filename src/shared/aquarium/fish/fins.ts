// Fins as distinct, translucent membrane shapes — the thing `anatomy.ts` no
// longer draws as additive bumps on the body outline. This is what actually
// makes a fish read as a fish: a dorsal that sweeps back into a point, a
// caudal fan with real rays, a pectoral that sits on the flank. The "one
// organism, bends together" property survives this split intact — it comes
// from the spine warp acting on ONE baked texture (see `spine.ts` /
// `core/sksl/warp.ts`), not from the outline being a single path. Splitting
// fins out is in fact a step TOWARD legacy pigment parity: the old renderer
// (`render-spec.ts`) clips patterns to the body only, and `pigment.ts`
// clipping to the full silhouette was the deviation, not the norm.
//
// ONE generic builder instead of six hand-authored shapes. A fin is a short
// table of CONTROL rays (angle + length from a hub anchored to the current
// body curve, so it tracks any re-sculpt), and everything drawn is derived:
//
// - the margin is a smooth spline through the control tips, so a fork
//   (lyretail) is just tips that recede and return;
// - the root is a BASE LINE (`uEnd`), not a point. A real dorsal is hinged
//   along a third of the back; hanging it off one point is what made the old
//   fins read as paddles on a stick;
// - the visible rays are resampled from the control table (`rayCount`), each
//   one curving out of its own spot on the base and forking near the margin.
//
// Control tips are measured from the hub even when the base is long, which is
// what `scripts/aquarium-design-editor.ts`'s drag handles assume.
//
// Dependency-free: no React/RN/Skia. Runs under plain Node.

import type { Box, XY } from "@/shared/aquarium/core/ir";
import type { DorsalId, TailId } from "@/shared/fish/types";

import type { Curve1D } from "./profile";

const F = (n: number) => n.toFixed(2);

export interface FinRay {
  dAngleDeg: number;
  lenFrac: number;
}

export interface FinSpec {
  /** 0 = nose, 1 = peduncle. */
  uRoot: number;
  side: "top" | "bottom" | "rear" | "flank";
  /** Local units the hub sits INSIDE the body edge — buried by the opaque skin fill. Unused for "rear"/"flank". */
  sink: number;
  /** Degrees from +x (tailward); -90 = up, +90 = down. */
  axisDeg: number;
  rays: FinRay[];
  /** `lenFrac` multiplies body half-height ("H") or full length ("L"). */
  ref: "H" | "L";
  /** + convex webbing between rays, − a forked/concave margin. Per-segment if an array (length = rays.length - 1). */
  bulge: number | number[];
  /** Margin ripple amplitude, as a fraction of each segment's length. */
  scallop: number;
  alpha: number;
  rayAlpha: number;
  /** Draw order relative to the opaque body fill — "behind" gets buried at the root, "front" overlays the flank. */
  layer: "behind" | "front";
  /** Only for side:"flank" — fraction of half-height, signed (+down). */
  flankY?: number;
  /** Where the fin's base ends along the body (top/bottom fins). Omit for a single-point root. */
  uEnd?: number;
  /** Height of the root line, local units ("rear"/"flank" fins). */
  rootSpread?: number;
  /** Rays actually drawn — independent of how many control rays shape the margin. */
  rayCount?: number;
  /** 0 = straight rays, 1 = rays leave along `axisDeg` and bend to their tip. Default 0.5. */
  sweep?: number;
}

export interface FinShape {
  d: string;
  /** Open path: just the tip-to-tip margin (no hub-radiating edges) — the fin's own outer rim, for callers that want to stroke the margin without the hub seam (see `anatomy.ts`'s unified body+tail silhouette). */
  rimD: string;
  /** Ray tip points in fan order, first-to-last — `rimD`'s endpoints (`tips[0]`, `tips[tips.length-1]`) as raw coordinates, for callers bridging into the rim without parsing the path string. */
  tips: XY[];
  rays: string[];
  /** The forked outer ends of `rays` — drawn finer. */
  branches: string[];
  /** Point on the membrane: `t` across the fan (0..1), `s` from root (0) to margin (1). */
  at: (t: number, s: number) => XY;
  /** Root-to-margin axis across the whole fin, for gradients. */
  gradFrom: XY;
  gradTo: XY;
  pivot: XY;
  tip: XY;
  bbox: Box;
  alpha: number;
  rayAlpha: number;
  layer: "behind" | "front";
}

export interface FinBuildContext {
  x0: number;
  length: number;
  halfHeight: number;
  baseTop: Curve1D;
  baseBottom: Curve1D;
  /** `(baseBottom(1) - baseTop(1)) / 2` — the peduncle's own vertical centre. */
  peduncleMidY: number;
}

function hubFor(spec: FinSpec, ctx: FinBuildContext): XY {
  const x = ctx.x0 + spec.uRoot * ctx.length;
  switch (spec.side) {
    case "top":
      return { x, y: -(ctx.baseTop(spec.uRoot) - spec.sink) };
    case "bottom":
      return { x, y: ctx.baseBottom(spec.uRoot) - spec.sink };
    case "rear":
      return { x, y: ctx.peduncleMidY };
    case "flank": {
      // A fraction of the LOCAL body cross-section at this u, not the fixed
      // fin-size reference height — the flank surface itself still has to
      // track each body's own actual width, or the hub ends up buried near
      // the spine (a fixed-height fraction is roughly zero relative to a
      // body that's ±20+ units deep there) instead of near the belly edge
      // where a pectoral actually attaches. Negative = toward the back,
      // positive = toward the belly.
      const frac = spec.flankY ?? 0;
      return frac < 0
        ? { x, y: -ctx.baseTop(spec.uRoot) * -frac }
        : { x, y: ctx.baseBottom(spec.uRoot) * frac };
    }
  }
}

/** Centripetal-ish Catmull-Rom through `knots`, evaluated at `t` in [0,1] across the whole chain. */
function splineAt(knots: readonly XY[], t: number): XY {
  const last = knots.length - 1;
  const pos = Math.max(0, Math.min(1, t)) * last;
  const i = Math.min(last - 1, Math.floor(pos));
  const k = pos - i;
  const p1 = knots[i];
  const p2 = knots[i + 1];
  const p0 = knots[i - 1] ?? { x: 2 * p1.x - p2.x, y: 2 * p1.y - p2.y };
  const p3 = knots[i + 2] ?? { x: 2 * p2.x - p1.x, y: 2 * p2.y - p1.y };
  const span = Math.hypot(p2.x - p1.x, p2.y - p1.y);
  // Tangents are clamped to this segment's own length, so a sharp lobe tip
  // next to a long segment can't fling the curve into a loop.
  const tangent = (a: XY, b: XY): XY => {
    const tx = (b.x - a.x) / 2;
    const ty = (b.y - a.y) / 2;
    const len = Math.hypot(tx, ty) || 1;
    const m = Math.min(1, span / len);
    return { x: tx * m, y: ty * m };
  };
  const m1 = tangent(p0, p2);
  const m2 = tangent(p1, p3);
  const k2 = k * k;
  const k3 = k2 * k;
  const h1 = 2 * k3 - 3 * k2 + 1;
  const h2 = k3 - 2 * k2 + k;
  const h3 = -2 * k3 + 3 * k2;
  const h4 = k3 - k2;
  return {
    x: h1 * p1.x + h2 * m1.x + h3 * p2.x + h4 * m2.x,
    y: h1 * p1.y + h2 * m1.y + h3 * p2.y + h4 * m2.y,
  };
}

/** Root position for the ray at `t` — along the body edge, or a short vertical line. */
function rootAt(spec: FinSpec, ctx: FinBuildContext, hub: XY, t: number): XY {
  if (spec.side === "top" || spec.side === "bottom") {
    if (spec.uEnd === undefined) return hub;
    const u = spec.uRoot + (spec.uEnd - spec.uRoot) * t;
    const edge = spec.side === "top" ? -ctx.baseTop(u) + spec.sink : ctx.baseBottom(u) - spec.sink;
    return { x: ctx.x0 + u * ctx.length, y: edge };
  }
  return { x: hub.x, y: hub.y + (t - 0.5) * (spec.rootSpread ?? 0) };
}

export function buildFin(spec: FinSpec, ctx: FinBuildContext): FinShape {
  const ref = spec.ref === "H" ? ctx.halfHeight : ctx.length;
  const hub = hubFor(spec, ctx);

  const tips: XY[] = spec.rays.map((r) => {
    const rad = ((spec.axisDeg + r.dAngleDeg) * Math.PI) / 180;
    const len = r.lenFrac * ref;
    return { x: hub.x + Math.cos(rad) * len, y: hub.y + Math.sin(rad) * len };
  });

  // Margin knots: the control tips, plus a bulged midpoint wherever `bulge`
  // asks for extra webbing (or a notch) between two of them.
  const knots: XY[] = [tips[0]];
  for (let i = 0; i < tips.length - 1; i++) {
    const a = tips[i];
    const b = tips[i + 1];
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const segLen = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    let nx = -(b.y - a.y) / segLen;
    let ny = (b.x - a.x) / segLen;
    if (nx * (hub.x - mid.x) + ny * (hub.y - mid.y) > 0) {
      nx = -nx;
      ny = -ny;
    }
    const push = ((Array.isArray(spec.bulge) ? spec.bulge[i] : spec.bulge) * segLen) / 2;
    // A midpoint ON the chord would pull the spline flat and facet the edge.
    if (Math.abs(push) < 0.01) {
      knots.push(b);
      continue;
    }
    knots.push({ x: mid.x + nx * push, y: mid.y + ny * push }, b);
  }

  const rayCount = Math.max(2, spec.rayCount ?? tips.length);
  const axis = {
    x: Math.cos((spec.axisDeg * Math.PI) / 180),
    y: Math.sin((spec.axisDeg * Math.PI) / 180),
  };
  const sweep = spec.sweep ?? 0.5;

  /** Root, control and tip of the (quadratic) ray at `t`. */
  const rayAt = (t: number): [XY, XY, XY] => {
    const root = rootAt(spec, ctx, hub, t);
    const tip = splineAt(knots, t);
    const half = Math.hypot(tip.x - root.x, tip.y - root.y) / 2;
    const midX = (root.x + tip.x) / 2;
    const midY = (root.y + tip.y) / 2;
    return [
      root,
      {
        x: midX + (root.x + axis.x * half - midX) * sweep,
        y: midY + (root.y + axis.y * half - midY) * sweep,
      },
      tip,
    ];
  };
  const at = (t: number, s: number): XY => {
    const [r, c, e] = rayAt(t);
    const q = 1 - s;
    return {
      x: q * q * r.x + 2 * q * s * c.x + s * s * e.x,
      y: q * q * r.y + 2 * q * s * c.y + s * s * e.y,
    };
  };

  // The margin dips very slightly between rays — webbing stretched between
  // stiffer struts. Zero at both ends so callers can bridge onto the tips.
  const STEPS_PER_RAY = 6;
  const marginSteps = (rayCount - 1) * STEPS_PER_RAY;
  const margin: XY[] = [];
  for (let i = 0; i <= marginSteps; i++) {
    const dip = Math.sin(((i % STEPS_PER_RAY) / STEPS_PER_RAY) * Math.PI) * spec.scallop;
    margin.push(at(i / marginSteps, 1 - dip));
  }
  const marginD = margin
    .slice(1)
    .map((p) => ` L ${F(p.x)} ${F(p.y)}`)
    .join("");

  const roots: XY[] = [];
  for (let i = 0; i <= 8; i++) roots.push(rootAt(spec, ctx, hub, i / 8));

  const [r0, c0, t0] = rayAt(0);
  const [r1, c1] = rayAt(1);
  const d =
    `M ${F(r0.x)} ${F(r0.y)} Q ${F(c0.x)} ${F(c0.y)} ${F(t0.x)} ${F(t0.y)}${marginD}` +
    ` Q ${F(c1.x)} ${F(c1.y)} ${F(r1.x)} ${F(r1.y)}` +
    roots
      .slice(0, -1)
      .reverse()
      .map((p) => ` L ${F(p.x)} ${F(p.y)}`)
      .join("") +
    " Z";
  const rimD = `M ${F(margin[0].x)} ${F(margin[0].y)}${marginD}`;

  const line = (points: XY[]) =>
    points.map((p, i) => `${i === 0 ? "M" : "L"} ${F(p.x)} ${F(p.y)}`).join(" ");
  const rays: string[] = [];
  const branches: string[] = [];
  const gap = 1 / (rayCount - 1);
  for (let i = 0; i < rayCount; i++) {
    const t = i * gap;
    const samples = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.88];
    rays.push(line(samples.map((s) => at(t, s))));
    for (const side of [-1, 1]) {
      const end = t + side * gap * 0.3;
      if (end < 0 || end > 1) continue;
      branches.push(line([at(t, 0.58), at(t + side * gap * 0.16, 0.78), at(end, 0.97)]));
    }
  }

  const all = [...roots, ...margin, ...tips];
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const bbox: Box = {
    x: minX,
    y: minY,
    width: Math.max(...xs) - minX,
    height: Math.max(...ys) - minY,
  };

  // Gradient axis: middle of the base, straight out to the farthest margin.
  const mean = (pts: XY[]): XY => ({
    x: pts.reduce((sum, p) => sum + p.x, 0) / pts.length,
    y: pts.reduce((sum, p) => sum + p.y, 0) / pts.length,
  });
  const gradFrom = mean(roots);
  const out = mean(margin);
  const outLen = Math.hypot(out.x - gradFrom.x, out.y - gradFrom.y) || 1;
  const dir = { x: (out.x - gradFrom.x) / outLen, y: (out.y - gradFrom.y) / outLen };
  const reach = Math.max(
    ...margin.map((p) => (p.x - gradFrom.x) * dir.x + (p.y - gradFrom.y) * dir.y),
  );

  return {
    d,
    rimD,
    tips,
    rays,
    branches,
    at,
    gradFrom,
    gradTo: { x: gradFrom.x + dir.x * reach, y: gradFrom.y + dir.y * reach },
    pivot: hub,
    tip: tips[Math.floor(tips.length / 2)],
    bbox,
    alpha: spec.alpha,
    rayAlpha: spec.rayAlpha,
    layer: spec.layer,
  };
}

// ---------------------------------------------------------------------------
// Trait tables — the extensibility seam. Local frame: x0 = -56, L = 104,
// FIN_REF_HALF_HEIGHT (H) = 26 (standard); peduncle midline y ≈ -0.75.
// Authored against `body-profile.ts`'s silhouette and cross-checked by
// `verify-aquarium.ts`'s hub/tip/simplicity assertions.
//
// Tall fins are bounded by the spine-warp fold budget (spine.ts), which
// `balloon` hits first. Re-run `yarn verify:aquarium` after growing one.
// ---------------------------------------------------------------------------

export const DORSAL_FIN: Record<DorsalId, FinSpec> = {
  standard: {
    uRoot: 0.42,
    uEnd: 0.71,
    rayCount: 13,
    sweep: 0.55,
    side: "top",
    sink: 7,
    axisDeg: -56,
    ref: "H",
    bulge: 0,
    scallop: 0.007,
    alpha: 1,
    rayAlpha: 0.5,
    layer: "behind",
    rays: [
      { dAngleDeg: -9.3, lenFrac: 1.012 },
      { dAngleDeg: 1.4, lenFrac: 1.387 },
      { dAngleDeg: 16.4, lenFrac: 1.632 },
      { dAngleDeg: 32.4, lenFrac: 1.748 },
      { dAngleDeg: 47.7, lenFrac: 1.773 },
      { dAngleDeg: 59.9, lenFrac: 1.652 },
    ],
  },
  sailfin: {
    uRoot: 0.34,
    uEnd: 0.8,
    rayCount: 18,
    sweep: 0.55,
    side: "top",
    sink: 8,
    axisDeg: -60,
    ref: "H",
    bulge: 0,
    scallop: 0.006,
    alpha: 1,
    rayAlpha: 0.5,
    layer: "behind",
    rays: [
      { dAngleDeg: -10.5, lenFrac: 1.198 },
      { dAngleDeg: -1.7, lenFrac: 1.707 },
      { dAngleDeg: 11.1, lenFrac: 2.03 },
      { dAngleDeg: 24.2, lenFrac: 2.265 },
      { dAngleDeg: 37.5, lenFrac: 2.392 },
      { dAngleDeg: 50.3, lenFrac: 2.394 },
      { dAngleDeg: 61.9, lenFrac: 2.203 },
    ],
  },
};

export const ANAL_FIN: FinSpec = {
  uRoot: 0.64,
  uEnd: 0.77,
  rayCount: 9,
  side: "bottom",
  sink: 6,
  axisDeg: 46,
  ref: "H",
  bulge: 0,
  scallop: 0.008,
  alpha: 0.95,
  rayAlpha: 0.45,
  layer: "behind",
  rays: [
    { dAngleDeg: 14.8, lenFrac: 0.723 },
    { dAngleDeg: 4, lenFrac: 1.046 },
    { dAngleDeg: -8.8, lenFrac: 1.227 },
    { dAngleDeg: -23.4, lenFrac: 1.204 },
    { dAngleDeg: -37.5, lenFrac: 1.064 },
  ],
};

export const PELVIC_NEAR_FIN: FinSpec = {
  uRoot: 0.4,
  uEnd: 0.47,
  rayCount: 7,
  side: "bottom",
  sink: 4,
  axisDeg: 58,
  ref: "H",
  bulge: 0.1,
  scallop: 0.008,
  alpha: 0.95,
  rayAlpha: 0.45,
  layer: "behind",
  rays: [
    { dAngleDeg: 7, lenFrac: 0.536 },
    { dAngleDeg: -2.1, lenFrac: 0.844 },
    { dAngleDeg: -15.4, lenFrac: 0.952 },
    { dAngleDeg: -30.6, lenFrac: 0.811 },
  ],
};

export const PELVIC_FAR_FIN: FinSpec = {
  uRoot: 0.38,
  uEnd: 0.44,
  rayCount: 6,
  side: "bottom",
  sink: 4,
  axisDeg: 62,
  ref: "H",
  bulge: 0.1,
  scallop: 0.008,
  alpha: 0.6,
  rayAlpha: 0.35,
  layer: "behind",
  rays: [
    { dAngleDeg: 10.5, lenFrac: 0.468 },
    { dAngleDeg: 0.6, lenFrac: 0.693 },
    { dAngleDeg: -14.5, lenFrac: 0.747 },
    { dAngleDeg: -35.3, lenFrac: 0.608 },
  ],
};

export const PECTORAL_NEAR_FIN: FinSpec = {
  uRoot: 0.29,
  flankY: 0.3,
  rootSpread: 5,
  rayCount: 10,
  side: "flank",
  sink: 0,
  axisDeg: 14,
  ref: "H",
  bulge: 0.1,
  scallop: 0.008,
  alpha: 0.8,
  rayAlpha: 0.45,
  layer: "front",
  rays: [
    { dAngleDeg: -25.3, lenFrac: 0.588 },
    { dAngleDeg: -8.8, lenFrac: 0.85 },
    { dAngleDeg: 4.4, lenFrac: 0.973 },
    { dAngleDeg: 21, lenFrac: 0.939 },
    { dAngleDeg: 35.4, lenFrac: 0.709 },
  ],
};

export const PECTORAL_FAR_FIN: FinSpec = {
  uRoot: 0.27,
  flankY: 0.72,
  rootSpread: 0,
  sweep: 0.15,
  rayCount: 6,
  side: "flank",
  sink: 0,
  axisDeg: 66,
  ref: "H",
  bulge: 0.1,
  scallop: 0.008,
  alpha: 0.4,
  rayAlpha: 0.3,
  layer: "behind",
  rays: [
    { dAngleDeg: 5.6, lenFrac: 0.501 },
    { dAngleDeg: -5.5, lenFrac: 0.719 },
    { dAngleDeg: -19.1, lenFrac: 0.792 },
    { dAngleDeg: -37.5, lenFrac: 0.626 },
  ],
};

export const CAUDAL_FIN: Record<TailId, FinSpec> = {
  round: {
    uRoot: 0.965,
    rootSpread: 13,
    rayCount: 19,
    sweep: 0.4,
    side: "rear",
    sink: 0,
    axisDeg: 0,
    ref: "L",
    bulge: 0,
    scallop: 0.005,
    alpha: 1,
    rayAlpha: 0.5,
    layer: "behind",
    rays: [
      { dAngleDeg: -52.6, lenFrac: 0.206 },
      { dAngleDeg: -42.6, lenFrac: 0.327 },
      { dAngleDeg: -29.6, lenFrac: 0.409 },
      { dAngleDeg: -14.9, lenFrac: 0.448 },
      { dAngleDeg: 0, lenFrac: 0.462 },
      { dAngleDeg: 14.9, lenFrac: 0.448 },
      { dAngleDeg: 29.6, lenFrac: 0.409 },
      { dAngleDeg: 42.6, lenFrac: 0.327 },
      { dAngleDeg: 52.6, lenFrac: 0.206 },
    ],
  },
  // Two long trailing lobes with a deep, smooth crescent between them.
  lyretail: {
    uRoot: 0.965,
    rootSpread: 13,
    rayCount: 25,
    sweep: 0.4,
    side: "rear",
    sink: 1,
    axisDeg: 0,
    ref: "L",
    bulge: 0,
    scallop: 0.004,
    alpha: 1,
    rayAlpha: 0.5,
    layer: "behind",
    rays: [
      { dAngleDeg: -50.5, lenFrac: 0.212 },
      { dAngleDeg: -39.1, lenFrac: 0.396 },
      { dAngleDeg: -33.2, lenFrac: 0.597 },
      { dAngleDeg: -29.7, lenFrac: 0.797 },
      { dAngleDeg: -26.6, lenFrac: 0.946 },
      { dAngleDeg: -25.9, lenFrac: 0.748 },
      { dAngleDeg: -22.2, lenFrac: 0.561 },
      { dAngleDeg: -12.5, lenFrac: 0.443 },
      { dAngleDeg: 0, lenFrac: 0.404 },
      { dAngleDeg: 12.5, lenFrac: 0.443 },
      { dAngleDeg: 22.2, lenFrac: 0.561 },
      { dAngleDeg: 25.9, lenFrac: 0.748 },
      { dAngleDeg: 26.6, lenFrac: 0.946 },
      { dAngleDeg: 29.7, lenFrac: 0.797 },
      { dAngleDeg: 33.2, lenFrac: 0.597 },
      { dAngleDeg: 39.1, lenFrac: 0.396 },
      { dAngleDeg: 50.5, lenFrac: 0.212 },
    ],
  },
};
