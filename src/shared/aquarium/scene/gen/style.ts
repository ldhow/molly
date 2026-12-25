// The scene's shared drawing vocabulary: how a piece of decor is inked and
// shaded, so every species reads as the work of one hand — and the same hand
// that drew the fish (`fish/bake-fish.ts`: a solid keyline, a few flat tones,
// no soft airbrushing).
//
// Three rules live here, and every generator in this folder follows them:
//
//   1. A KEYLINE closes every form. Without one a piece is a colour patch
//      that dissolves into the water behind it; with one it is an object.
//   2. Shading is FLAT TONES with hard edges — a lit side and a shaded side —
//      not a gradient. A soft gradient averages out to one mid-tone at the
//      size decor is actually drawn.
//   3. Shadows go cool and deep, lights go warm (`shade` / `glow`). Mixing
//      toward plain black or white greys a colour out as it shades it.
//
// Dependency-free: no React/RN/Skia.

import type { Node, Paint, XY } from "@/shared/aquarium/core/ir";
import { mix } from "@/shared/lib/color";

/** Deep pond teal — what a colour falls toward in shadow under green water. */
const COOL_DARK = [10, 34, 38] as const;
/** Sunlit surface light, slightly golden. */
const WARM_LIGHT = [255, 247, 205] as const;

export const shade = (hex: string, t: number) => mix(hex, COOL_DARK, t);
export const glow = (hex: string, t: number) => mix(hex, WARM_LIGHT, t);

/** The keyline colour for a form filled with `hex` — its own hue, taken most of the way into shadow. */
export const ink = (hex: string) => shade(hex, 0.68);

/** Keyline weight at decor scale 1. Lighter than the fish's 2.1: decor must sit BEHIND the fish in the visual hierarchy. */
export const LINE = 1.5;

const F = (n: number) => n.toFixed(2);

export function solid(color: string, opacity?: number): Paint {
  return opacity === undefined ? { type: "solid", color } : { type: "solid", color, opacity };
}

/** A stroked outline of `d`. */
export function keyline(d: string, color: string, width = LINE, opacity = 0.9): Node {
  return { kind: "path", d, paint: solid(color, opacity), stroke: { width } };
}

export function polygonPath(points: readonly XY[]): string {
  let d = `M ${F(points[0].x)} ${F(points[0].y)}`;
  for (let i = 1; i < points.length; i++) d += ` L ${F(points[i].x)} ${F(points[i].y)}`;
  return d + " Z";
}

/**
 * A closed polygon with every corner cut back by `radius` and bridged with a
 * quadratic — worn stone, not cut glass. `radius` is clamped per corner to a
 * third of the shorter adjacent edge so a short edge can't invert.
 */
export function roundedPolygonPath(
  points: readonly XY[],
  radius: number,
  /** Indices left as hard corners — a stone's two base corners, which sit in the sand. */
  sharp: readonly number[] = [],
): string {
  const n = points.length;
  let d = "";
  for (let i = 0; i < n; i++) {
    if (sharp.includes(i)) {
      d += `${i === 0 ? "M" : " L"} ${F(points[i].x)} ${F(points[i].y)}`;
      continue;
    }
    const prev = points[(i + n - 1) % n];
    const cur = points[i];
    const next = points[(i + 1) % n];
    const inLen = Math.hypot(cur.x - prev.x, cur.y - prev.y) || 1;
    const outLen = Math.hypot(next.x - cur.x, next.y - cur.y) || 1;
    const r = Math.min(radius, inLen / 3, outLen / 3);
    const a = {
      x: cur.x + ((prev.x - cur.x) / inLen) * r,
      y: cur.y + ((prev.y - cur.y) / inLen) * r,
    };
    const b = {
      x: cur.x + ((next.x - cur.x) / outLen) * r,
      y: cur.y + ((next.y - cur.y) / outLen) * r,
    };
    d += `${i === 0 ? "M" : " L"} ${F(a.x)} ${F(a.y)} Q ${F(cur.x)} ${F(cur.y)} ${F(b.x)} ${F(b.y)}`;
  }
  return d + " Z";
}

/** A smooth closed curve through `points` (closed Catmull-Rom, emitted as cubics). */
export function blobPath(points: readonly XY[]): string {
  const n = points.length;
  let d = `M ${F(points[0].x)} ${F(points[0].y)}`;
  for (let i = 0; i < n; i++) {
    const p0 = points[(i + n - 1) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    d += ` C ${F(p1.x + (p2.x - p0.x) / 6)} ${F(p1.y + (p2.y - p0.y) / 6)} ${F(p2.x - (p3.x - p1.x) / 6)} ${F(p2.y - (p3.y - p1.y) / 6)} ${F(p2.x)} ${F(p2.y)}`;
  }
  return d + " Z";
}

/** An axis-aligned ellipse as a path — the IR's `circle` can't be squashed, and pebbles/cut-ends need to be. */
export function ellipsePath(cx: number, cy: number, rx: number, ry: number): string {
  const k = 0.5523;
  return (
    `M ${F(cx - rx)} ${F(cy)}` +
    ` C ${F(cx - rx)} ${F(cy - ry * k)} ${F(cx - rx * k)} ${F(cy - ry)} ${F(cx)} ${F(cy - ry)}` +
    ` C ${F(cx + rx * k)} ${F(cy - ry)} ${F(cx + rx)} ${F(cy - ry * k)} ${F(cx + rx)} ${F(cy)}` +
    ` C ${F(cx + rx)} ${F(cy + ry * k)} ${F(cx + rx * k)} ${F(cy + ry)} ${F(cx)} ${F(cy + ry)}` +
    ` C ${F(cx - rx * k)} ${F(cy + ry)} ${F(cx - rx)} ${F(cy + ry * k)} ${F(cx - rx)} ${F(cy)} Z`
  );
}

/**
 * One soft tuft — moss on a stone, a carpet-plant clump: a disc with a dark
 * under-lip and a small lit cap. Three flat tones, no outline; a keyline on
 * something this small is all line and no shape.
 */
export function tuft(cx: number, cy: number, r: number, color: string): Node[] {
  return [
    { kind: "circle", cx, cy: cy + r * 0.34, r, paint: solid(shade(color, 0.5)) },
    { kind: "circle", cx, cy, r, paint: solid(color) },
    {
      kind: "circle",
      cx: cx - r * 0.25,
      cy: cy - r * 0.3,
      r: r * 0.45,
      paint: solid(glow(color, 0.28)),
    },
  ];
}
