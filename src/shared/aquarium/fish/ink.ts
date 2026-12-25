// Ink markings: black (or red) pigment the way it sits on a real molly.
//
// Reference photos of zebra, tiger and sanke mollies all show the same thing:
// a marking has no drawn outline. Pigment fills whole scales, so every edge is
// ragged at scale size, and flecks break off around it. On fins it runs along
// the rays in streaks. A smooth filled path, however well shaped, reads as a
// sticker next to that.
//
// So a marking here is a FIELD over the body, `(u, v) -> strength`, sampled on
// a fine staggered grid: a cell is inked where strength plus noise is positive.
// All cells of one colour merge into a single path, so a marking costs one draw.
//
// Dependency-free: no React/RN/Skia. Runs under plain Node.

import type { Node, XY } from "@/shared/aquarium/core/ir";
import { lerp, seededKey } from "@/shared/aquarium/core/pigment-toolkit";
import { makeRng } from "@/shared/lib/rng";

import type { FinShape } from "./fins";
import type { PigmentGeom } from "./pigment";

/** Positions are body-relative: `u` nose -> peduncle, `v` back (0) -> belly (1). */
export type InkMark =
  /** Broken vertical bars falling from the back. */
  | {
      kind: "bars";
      color: string;
      from: number;
      to: number;
      count: number;
      /** Half-width in `u`. */
      width: number;
      /** How far down the flank the longest bars reach. */
      reach: number;
    }
  /** Everything ahead of `to` — a tancho cap or a dark face. `reach` is how far down it comes. */
  | { kind: "cap"; color: string; to: number; reach: number; strength?: number }
  /** One irregular patch. */
  | { kind: "blot"; color: string; u: number; v: number; ru: number; rv: number }
  /** Uneven flecks over a region; `amount` 0-1 is roughly the share covered. */
  | {
      kind: "mottle";
      color: string;
      u: [number, number];
      v: [number, number];
      amount: number;
    };

/** A streak of pigment following the fin rays: `t` across the fan, `s` root -> margin. */
export interface FinStreak {
  color: string;
  t: number;
  width: number;
  s: [number, number];
}

export interface FinInk {
  streaks?: FinStreak[];
  /** Fine dots on the membrane. */
  specks?: { color: string; amount: number };
}

export interface InkPattern {
  type: "ink";
  marks: InkMark[];
  dorsal?: FinInk;
  caudal?: FinInk;
}

/** Cell spacing, local units — a bit under half a scale, so edges break finer than the scales do. */
const CELL = 1.25;

/** Smooth 2-D value noise in [-1, 1]. */
function makeNoise(rng: () => number): (x: number, y: number) => number {
  const SIZE = 32;
  const grid = Array.from({ length: SIZE * SIZE }, () => rng() * 2 - 1);
  const cell = (ix: number, iy: number) =>
    grid[(((iy % SIZE) + SIZE) % SIZE) * SIZE + (((ix % SIZE) + SIZE) % SIZE)];
  const ease = (t: number) => t * t * (3 - 2 * t);
  return (x, y) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = ease(x - ix);
    const fy = ease(y - iy);
    return lerp(
      lerp(cell(ix, iy), cell(ix + 1, iy), fx),
      lerp(cell(ix, iy + 1), cell(ix + 1, iy + 1), fx),
      fy,
    );
  };
}

/** Signed strength of a mark at `(u, v)`: about 1 at its heart, 0 at its edge. */
function fieldFor(mark: InkMark, rng: () => number): (u: number, v: number) => number {
  switch (mark.kind) {
    case "bars": {
      const step = (mark.to - mark.from) / Math.max(1, mark.count - 1);
      const bars = Array.from({ length: mark.count }, (_, i) => ({
        u: mark.from + step * i + (rng() - 0.5) * step * 0.35,
        width: mark.width * lerp(0.65, 1.3, rng()),
        reach: mark.reach * (i % 2 ? lerp(0.6, 0.85, rng()) : lerp(0.85, 1.05, rng())),
        lean: lerp(-0.02, 0.05, rng()),
        phase: rng() * 6,
      }));
      return (u, v) => {
        let best = -2;
        for (const b of bars) {
          const centre = b.u + b.lean * v + Math.sin(v * 7 + b.phase) * 0.008;
          const across = 1 - Math.abs(u - centre) / (b.width * lerp(1.15, 0.7, v / b.reach));
          const down = (b.reach - v) * 6;
          best = Math.max(best, Math.min(across, down));
        }
        return best;
      };
    }
    case "cap":
      return (u, v) => Math.min((mark.to - u) * 22, (mark.reach - v) * 7) * (mark.strength ?? 1);
    case "blot": {
      const du = (rng() - 0.5) * 0.06;
      const dv = (rng() - 0.5) * 0.08;
      return (u, v) => 1 - Math.hypot((u - mark.u - du) / mark.ru, (v - mark.v - dv) / mark.rv);
    }
    case "mottle":
      return (u, v) => {
        const edge = Math.min(
          (u - mark.u[0]) * 18,
          (mark.u[1] - u) * 18,
          (v - mark.v[0]) * 9,
          (mark.v[1] - v) * 9,
        );
        return Math.min(mark.amount * 1.3 - 0.75, edge);
      };
  }
}

/**
 * One pigment fleck: a small ellipse at a random tilt. Tilt and jitter matter
 * — aligned cells on a grid turn every edge into pixel stairs.
 */
function fleckD(p: XY, r: number, rng: () => number): string {
  const rx = r * lerp(1, 1.55, rng());
  const ry = r * lerp(0.75, 1, rng());
  const angle = rng() * Math.PI;
  const dx = Math.cos(angle) * rx;
  const dy = Math.sin(angle) * rx;
  const deg = ((angle * 180) / Math.PI).toFixed(0);
  const arc = `a ${rx.toFixed(2)} ${ry.toFixed(2)} ${deg} 1 0`;
  return (
    `M ${(p.x - dx).toFixed(2)} ${(p.y - dy).toFixed(2)} ` +
    `${arc} ${(dx * 2).toFixed(2)} ${(dy * 2).toFixed(2)} ${arc} ${(-dx * 2).toFixed(2)} ${(-dy * 2).toFixed(2)} Z `
  );
}

export function inkPrimitives(
  id: string,
  pattern: InkPattern,
  geom: PigmentGeom,
  seed: number,
): Node[] {
  const out: Node[] = [];
  pattern.marks.forEach((mark, index) => {
    const rng = makeRng(seededKey(`ink-${id}-${index}`, seed));
    const field = fieldFor(mark, rng);
    const noise = makeNoise(rng);
    let solid = "";
    // Runs past both ends so a cap covers the snout and bars reach the tail root.
    const x0 = geom.x0 - 8;
    const x1 = geom.x0 + geom.length + 7;
    let row = 0;
    for (let y = geom.backPeak.y - 1; y <= geom.bellyLow.y + 1; y += CELL, row++) {
      for (let x = x0 + (row % 2 ? CELL / 2 : 0); x <= x1; x += CELL) {
        const u = (x - geom.x0) / geom.length;
        const cu = Math.max(0, Math.min(1, u));
        const top = -geom.topAt(cu);
        const v = (y - top) / (geom.bottomAt(cu) - top);
        if (v < -0.12 || v > 1.1) continue;
        // Coarse noise shapes the edge into lobes, fine noise breaks it up.
        const n = noise(x * 0.14, y * 0.14) * 0.6 + noise(x * 0.42 + 9, y * 0.42) * 0.55;
        const strength = field(u, v) + n + (rng() - 0.5) * 0.3;
        if (strength > 0) {
          const jittered = { x: x + (rng() - 0.5) * CELL, y: y + (rng() - 0.5) * CELL };
          solid += fleckD(jittered, CELL * lerp(0.42, 0.72, Math.min(1, strength * 1.6)), rng);
        }
      }
    }
    if (!solid) return;
    const paint = { type: "solid", color: mark.color } as const;
    out.push(
      // A faint bloom under the cells: pigment showing through the skin around them.
      { kind: "path", d: solid, paint: { ...paint, opacity: 0.35 }, blur: 1.1, clip: geom.d },
      { kind: "path", d: solid, paint: { ...paint, opacity: 0.94 }, blur: 0.12, clip: geom.d },
    );
  });
  return out;
}

/** Fin markings, for the slot under the rays in `bake-fish.ts`'s `finMembraneNodes`. */
export function finInkNodes(fin: FinShape, ink: FinInk, seedKey: string): Node[] {
  const rng = makeRng(seedKey);
  const noise = makeNoise(rng);
  const out: Node[] = [];
  for (const streak of ink.streaks ?? []) {
    let d = "";
    for (let t = Math.max(0, streak.t - streak.width * 1.6); t <= 1; t += 0.008) {
      if (t > streak.t + streak.width * 1.6) break;
      for (let s = streak.s[0]; s < streak.s[1]; s += 0.035) {
        const across = 1 - Math.abs(t - streak.t) / streak.width;
        const along = Math.min((s - streak.s[0]) * 12 + 0.6, (streak.s[1] - s) * 2.6 - 0.3);
        // Noise stretched along the ray, so gaps open lengthwise like the rays do.
        const n = noise(t * 70, s * 5) * 0.75 + (rng() - 0.5) * 0.4;
        if (Math.min(across, along) + n <= 0) continue;
        const start = s + (rng() - 0.5) * 0.04;
        const a = fin.at(t, Math.max(0, start));
        const b = fin.at(t, Math.min(1, start + 0.05));
        d += `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} L ${b.x.toFixed(2)} ${b.y.toFixed(2)} `;
      }
    }
    if (d) {
      out.push({
        kind: "path",
        d,
        paint: { type: "solid", color: streak.color, opacity: 0.92 },
        stroke: { width: 0.75 },
      });
    }
  }
  if (ink.specks) {
    let d = "";
    for (let s = 0.2; s < 0.9; s += 0.09) {
      for (let t = 0.05; t < 0.96; t += 0.05) {
        if (rng() > ink.specks.amount) continue;
        const p = fin.at(t + (rng() - 0.5) * 0.03, s + (rng() - 0.5) * 0.05);
        d += fleckD(p, lerp(0.35, 0.75, rng()), rng);
      }
    }
    if (d)
      out.push({
        kind: "path",
        d,
        paint: { type: "solid", color: ink.specks.color, opacity: 0.9 },
      });
  }
  return out;
}
