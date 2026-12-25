// The Decor Store's man-made and novelty pieces, drawn with the same inked,
// flat-tone vocabulary as the plants and stones (`style.ts`) so a treasure
// chest reads as the work of the same hand as the driftwood beside it.
//
// Local space: origin at the base, +y down, forms rising to -y.
//
// Dependency-free: no React/RN/Skia.

import type { Box, Node, XY } from "@/shared/aquarium/core/ir";
import { unionBox } from "@/shared/aquarium/core/ir";
import type { Generator } from "@/shared/aquarium/scene/types";
import { makeRng } from "@/shared/lib/rng";

import { contactShadow } from "./ground";
import {
  blobPath,
  ellipsePath,
  glow,
  ink,
  keyline,
  LINE,
  polygonPath,
  roundedPolygonPath,
  shade,
  solid,
} from "./style";

const F = (n: number) => n.toFixed(2);

const MOSS = "#4f9a45";

export const generateMossBall: Generator = ({ seed, scale }) => {
  const rng = makeRng(`mossBall-${seed}`);
  const r = 22 * scale;
  const cy = -r * 0.86;
  // A lumpy circle: enough wobble to be a living thing, not a green billiard ball.
  const outline: XY[] = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    const k = r * (0.98 + rng() * 0.04);
    return { x: Math.cos(a) * k, y: cy + Math.sin(a) * k * 0.94 };
  });
  const body = blobPath(outline);
  const nodes: Node[] = [
    { kind: "path", d: body, paint: solid(shade(MOSS, 0.34)) },
    {
      kind: "path",
      d: ellipsePath(-r * 0.14, cy - r * 0.16, r, r * 0.92),
      clip: body,
      paint: solid(MOSS),
    },
    {
      kind: "path",
      d: ellipsePath(-r * 0.34, cy - r * 0.42, r * 0.5, r * 0.36),
      clip: body,
      paint: solid(glow(MOSS, 0.26)),
    },
  ];
  // Short strokes combed outward from the centre are what say "moss".
  for (let i = 0; i < 26; i++) {
    const a = rng() * Math.PI * 2;
    const d = r * (0.25 + rng() * 0.6);
    const x = Math.cos(a) * d;
    const y = cy + Math.sin(a) * d * 0.92;
    const len = r * 0.14;
    nodes.push(
      keyline(
        `M ${F(x)} ${F(y)} L ${F(x + Math.cos(a) * len)} ${F(y + Math.sin(a) * len)}`,
        y < cy ? glow(MOSS, 0.4) : shade(MOSS, 0.55),
        LINE * 0.7 * scale,
        0.75,
      ),
    );
  }
  nodes.push(keyline(body, ink(MOSS), LINE * scale));
  const shadow = contactShadow(r * 1.15, 0.4);
  const bbox: Box = { x: -r * 1.1, y: cy - r * 1.05, width: r * 2.2, height: r * 2.1 };
  return {
    nodes: [shadow.node, ...nodes],
    bbox: unionBox(bbox, shadow.box),
    anchors: [],
    swayHeight: 0,
  };
};

const CLAY = "#c5744a";

export const generateClayPot: Generator = ({ scale, mirror = false }) => {
  const dir = mirror ? -1 : 1;
  const P = (x: number, y: number): XY => ({ x: x * scale * dir, y: y * scale });
  // An amphora half sunk in the bed and leaning, mouth up to one side.
  const lean = (x: number, y: number): XY => {
    const a = 0.3;
    return P(x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a) + 4);
  };
  const right = [
    lean(9, -78),
    lean(9, -68),
    lean(24, -54),
    lean(29, -34),
    lean(22, -12),
    lean(12, 2),
  ];
  const left = [
    lean(-12, 2),
    lean(-22, -12),
    lean(-29, -34),
    lean(-24, -54),
    lean(-9, -68),
    lean(-9, -78),
  ];
  const body = blobPath([...right, ...left]);
  const lit = blobPath([
    lean(-4, -66),
    lean(-14, -52),
    lean(-19, -34),
    lean(-12, -14),
    lean(-3, -30),
    lean(-2, -52),
  ]);
  const mouthC = lean(0, -79);
  const mouth = ellipsePath(mouthC.x, mouthC.y, 13 * scale, 6 * scale);
  const hole = ellipsePath(mouthC.x, mouthC.y, 8.5 * scale, 3.4 * scale);
  const handle = (side: number) => {
    const a = lean(side * 10, -70);
    const b = lean(side * 32, -72);
    const c = lean(side * 25, -48);
    return `M ${F(a.x)} ${F(a.y)} Q ${F(b.x)} ${F(b.y)} ${F(c.x)} ${F(c.y)}`;
  };
  const band = (y: number, half: number) => {
    const a = lean(-half, y);
    const m = lean(0, y + 7);
    const b = lean(half, y);
    return `M ${F(a.x)} ${F(a.y)} Q ${F(m.x)} ${F(m.y)} ${F(b.x)} ${F(b.y)}`;
  };
  const stroke = (d: string, color: string, w: number): Node => ({
    kind: "path",
    d,
    paint: solid(color),
    stroke: { width: w * scale },
  });
  const nodes: Node[] = [];
  for (const side of [-1, 1]) {
    nodes.push(stroke(handle(side), ink(CLAY), 7), stroke(handle(side), shade(CLAY, 0.18), 4));
  }
  nodes.push(
    { kind: "path", d: body, paint: solid(shade(CLAY, 0.26)) },
    {
      kind: "path",
      d: ellipsePath(lean(-7, -34).x, lean(-7, -34).y, 25 * scale, 40 * scale),
      clip: body,
      paint: solid(CLAY),
    },
    { kind: "path", d: lit, clip: body, paint: solid(glow(CLAY, 0.28)) },
    { ...stroke(band(-50, 28), "#7c3a2a", 3.2), clip: body } as Node,
    { ...stroke(band(-42, 32), "#f0d9ad", 2), clip: body } as Node,
    keyline(body, ink(CLAY), LINE * 1.15 * scale),
    { kind: "path", d: mouth, paint: solid(glow(CLAY, 0.12)) },
    keyline(mouth, ink(CLAY), LINE * scale),
    { kind: "path", d: hole, paint: solid(shade(CLAY, 0.8)) },
  );
  const shadow = contactShadow(34 * scale, 0.45);
  const bbox: Box = { x: -52 * scale, y: -86 * scale, width: 104 * scale, height: 94 * scale };
  return {
    nodes: [shadow.node, ...nodes],
    bbox: unionBox(bbox, shadow.box),
    anchors: [],
    swayHeight: 0,
  };
};

const WOOD = "#8a5530";
const BRASS = "#e2b34a";

export const generateTreasureChest: Generator = ({ seed, scale, mirror = false }) => {
  const rng = makeRng(`treasureChest-${seed}`);
  const dir = mirror ? -1 : 1;
  const P = (x: number, y: number): XY => ({ x: x * scale * dir, y: y * scale });
  const poly = (pts: [number, number][]) => polygonPath(pts.map(([x, y]) => P(x, y)));
  const nodes: Node[] = [];

  // Lid, thrown open behind the box.
  const lid = roundedPolygonPath(
    [P(-38, -34), P(-44, -58), P(-36, -70), P(30, -70), P(40, -58), P(38, -34)],
    6 * scale,
  );
  const lidInner = poly([
    [-35, -36],
    [-39, -55],
    [35, -55],
    [35, -36],
  ]);
  nodes.push(
    { kind: "path", d: lid, paint: solid(WOOD) },
    {
      kind: "path",
      d: poly([
        [-46, -72],
        [42, -72],
        [40, -63],
        [-44, -63],
      ]),
      clip: lid,
      paint: solid(glow(WOOD, 0.22)),
    },
    { kind: "path", d: lidInner, clip: lid, paint: solid(shade(WOOD, 0.62)) },
    keyline(lid, ink(WOOD), LINE * 1.15 * scale),
  );

  // The hoard: a heap of coins, drawn back to front so near ones overlap.
  for (const [row, count, y] of [
    [0, 5, -45],
    [1, 7, -40],
    [2, 8, -35],
  ] as const) {
    for (let i = 0; i < count; i++) {
      const half = 15 + row * 7;
      const c = P(-half + (2 * half * i) / (count - 1) + (rng() - 0.5) * 3, y + rng() * 2);
      const coin = ellipsePath(c.x, c.y, 5.2 * scale, 3.8 * scale);
      nodes.push(
        { kind: "path", d: coin, paint: solid(BRASS) },
        {
          kind: "path",
          d: ellipsePath(c.x - 1.2 * scale, c.y - 1 * scale, 2.4 * scale, 1.5 * scale),
          paint: solid(glow(BRASS, 0.6)),
        },
        keyline(coin, ink(BRASS), LINE * 0.6 * scale, 0.8),
      );
    }
  }
  for (const [x, y, color] of [
    [-18, -44, "#e0506a"],
    [14, -46, "#4cc3d9"],
  ] as const) {
    const gem = poly([
      [x - 5, y],
      [x - 2.5, y - 5],
      [x + 2.5, y - 5],
      [x + 5, y],
      [x, y + 6],
    ]);
    nodes.push(
      { kind: "path", d: gem, paint: solid(color) },
      {
        kind: "path",
        d: poly([
          [x - 2.5, y - 5],
          [x + 2.5, y - 5],
          [x, y],
        ]),
        paint: solid(glow(color, 0.5)),
      },
      keyline(gem, ink(color), LINE * 0.7 * scale),
    );
  }

  // Box front.
  const box = roundedPolygonPath([P(-40, -34), P(40, -34), P(37, 3), P(-37, 3)], 3 * scale);
  nodes.push(
    { kind: "path", d: box, paint: solid(WOOD) },
    {
      kind: "path",
      d: poly([
        [8, -36],
        [44, -36],
        [44, 5],
        [2, 5],
      ]),
      clip: box,
      paint: solid(shade(WOOD, 0.24)),
    },
    {
      kind: "path",
      d: poly([
        [-42, -36],
        [42, -36],
        [42, -30],
        [-42, -30],
      ]),
      clip: box,
      paint: solid(glow(WOOD, 0.24)),
    },
  );
  for (const y of [-20, -8]) {
    const a = P(-40, y);
    const b = P(40, y);
    nodes.push({
      ...keyline(`M ${F(a.x)} ${F(a.y)} L ${F(b.x)} ${F(b.y)}`, ink(WOOD), LINE * 0.8 * scale, 0.7),
      clip: box,
    } as Node);
  }
  for (const x of [-28, 28]) {
    const strap = poly([
      [x - 4, -34],
      [x + 4, -34],
      [x + 4, 3],
      [x - 4, 3],
    ]);
    nodes.push(
      { kind: "path", d: strap, paint: solid(x < 0 ? BRASS : shade(BRASS, 0.2)) },
      keyline(strap, ink(BRASS), LINE * 0.8 * scale),
    );
  }
  const lock = roundedPolygonPath([P(-6, -30), P(6, -30), P(6, -16), P(-6, -16)], 2 * scale);
  const hole = P(0, -22);
  nodes.push(
    keyline(box, ink(WOOD), LINE * 1.15 * scale),
    { kind: "path", d: lock, paint: solid(BRASS) },
    keyline(lock, ink(BRASS), LINE * 0.9 * scale),
    { kind: "circle", cx: hole.x, cy: hole.y, r: 1.9 * scale, paint: solid(ink(BRASS)) },
  );
  const shadow = contactShadow(48 * scale, 0.45, 0.24);
  const bbox: Box = { x: -48 * scale, y: -74 * scale, width: 96 * scale, height: 80 * scale };
  return {
    nodes: [shadow.node, ...nodes],
    bbox: unionBox(bbox, shadow.box),
    anchors: [],
    swayHeight: 0,
  };
};
