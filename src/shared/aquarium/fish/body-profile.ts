// The authored body silhouette — hand-tuned half-height control points, NOT
// derived from `@/shared/fish/render-spec.ts` (the legacy 2D renderer) or
// any other source. `profile.ts`'s `pchip()` (Fritsch-Carlson monotone
// cubic) guarantees a smooth, non-overshooting, non-self-intersecting
// profile from any sensibly-spaced table of positive `y`s, so these numbers
// are directly editable art, not a fit — see `anatomy.ts`'s header for why
// this replaced `legacy-fit.ts`.
//
// Art direction: `standard` is a lean molly (aspect ~2.3:1); `balloon` is its
// own short, deep-bodied type (~1.4:1), not a second point on the same axis.
// Both share a crest forward of centre, a belly past centre, and an on-axis
// peduncle. The accepted ranges are `PROPORTION_SPEC` in
// `scripts/verify-aquarium.ts` — fix the table, not the range.
//
// Measurement convention (state it explicitly, the old comment didn't):
// aspect = length(nose -> peduncle) / max(top(u) + bottom(u)) over u in [0,1].
//
// `u = 0` is the nose PLANE (the true nose tip sits further out at
// `x0 - noseCap's bulge`, see anatomy.ts's `noseCapPoints`), `u = 1` is the
// peduncle. Each table carries one extra point at `u ≈ 1.10` purely to set
// the PCHIP end TANGENT at `u = 1` — `anatomy.ts` only ever samples
// `u in [0,1]`, so this point never appears in the outline itself, but
// without it the curve's derivative at u=1 flattens instead of continuing to
// narrow, and the peduncle reads as a cut-off rather than a waist.
//
// Dependency-free: no React/RN/Skia. Runs under plain Node for
// `scripts/verify-aquarium.ts` and `scripts/aquarium-preview.ts`.

import type { BodyId } from "@/shared/fish/types";

import type { CurvePoint } from "./profile";

export interface BodyProfile {
  /** Nose plane in local coords. */
  x0: number;
  /** Nose plane -> peduncle. */
  length: number;
  top: CurvePoint[];
  bottom: CurvePoint[];
}

// Drawn from a real molly: a small blunt mouth set high on the snout, a back
// that rises in one unbroken line to the dorsal, a full belly past centre,
// and a sturdy peduncle that levels off before the tail — the flat run at
// u > 0.95 is what lets the caudal continue the body instead of capping it.
const STANDARD: BodyProfile = {
  x0: -56,
  length: 104,
  top: [
    { x: 0, y: 6.6 },
    { x: 0.05, y: 9.3 },
    { x: 0.12, y: 12.6 },
    { x: 0.2, y: 15.8 },
    { x: 0.3, y: 18.8 },
    { x: 0.42, y: 20.3 },
    { x: 0.54, y: 19.4 },
    { x: 0.66, y: 16.6 },
    { x: 0.78, y: 12.8 },
    { x: 0.88, y: 10 },
    { x: 0.95, y: 8.9 },
    { x: 1, y: 8.6 },
    { x: 1.1, y: 8.4 },
  ],
  bottom: [
    { x: 0, y: 4.7 },
    { x: 0.05, y: 8.3 },
    { x: 0.12, y: 12.9 },
    { x: 0.2, y: 17.2 },
    { x: 0.3, y: 21.3 },
    { x: 0.4, y: 23.9 },
    { x: 0.53, y: 24.7 },
    { x: 0.61, y: 23.6 },
    { x: 0.7, y: 19.6 },
    { x: 0.8, y: 14.2 },
    { x: 0.88, y: 10.6 },
    { x: 0.95, y: 8.9 },
    { x: 1, y: 8.4 },
    { x: 1.1, y: 8.2 },
  ],
};

const BALLOON: BodyProfile = {
  x0: -48,
  length: 92,
  top: [
    { x: 0, y: 8.6 },
    { x: 0.06, y: 12.4 },
    { x: 0.14, y: 17.8 },
    { x: 0.24, y: 23 },
    { x: 0.34, y: 25.8 },
    { x: 0.44, y: 26.6 },
    { x: 0.55, y: 25.2 },
    { x: 0.66, y: 21 },
    { x: 0.78, y: 15 },
    { x: 0.88, y: 11.2 },
    { x: 0.95, y: 9.6 },
    { x: 1, y: 9.2 },
    { x: 1.1, y: 9 },
  ],
  bottom: [
    { x: 0, y: 7.6 },
    { x: 0.05, y: 14 },
    { x: 0.12, y: 22.5 },
    { x: 0.2, y: 30.5 },
    { x: 0.3, y: 36.6 },
    { x: 0.41, y: 38.8 },
    { x: 0.54, y: 39.6 },
    { x: 0.63, y: 37.4 },
    { x: 0.74, y: 30.4 },
    { x: 0.83, y: 20.5 },
    { x: 0.9, y: 13 },
    { x: 0.96, y: 9.4 },
    { x: 1, y: 8.6 },
    { x: 1.1, y: 8.4 },
  ],
};

export const BODY_PROFILES: Record<BodyId, BodyProfile> = {
  standard: STANDARD,
  balloon: BALLOON,
};
