// V2's own pattern vocabulary — an override layer on top of
// `@/shared/fish/catalog.ts`'s `COLOR_DEFS`, covering only the 6 color
// varieties (zebra, tiger, sakura, caramelZebra, electricBlue, sanke) that
// shipped as `custom` (1,726 hand-drawn shapes in the OLD renderer's local
// coordinates — see `pigment.ts`'s header). This renderer draws its own
// original patterns for those 6 instead.
//
// Why an override file and not editing `catalog.ts` directly: `catalog.ts`
// also feeds the legacy 2D renderer (`render-spec.ts`) and the 3D renderer's
// skin bake — editing it would change those two renderers' fish too, and
// force new pattern types into the legacy renderer's exhaustive pattern
// switch just to keep it compiling, violating this tree's standing rule of
// never touching the old renderer's files (see `aquarium/README.md`). Once
// the legacy renderer is eventually deleted, fold `OVERRIDES` back into
// `catalog.ts` and delete this file.
//
// `custom` is excluded from `AquariumPattern` by construction, not
// convention — a hand-placed absolute-coordinate shape can never reach this
// renderer again; `pigment.ts`'s `patternPrimitives` has no `case "custom"`.
//
// Dependency-free: no React/RN/Skia. Runs under plain Node.

import { getColorDef } from "@/shared/fish/catalog";
import { isGeneratedColorId, resolveRecipe } from "@/shared/fish/generated-breed";
import type { BuiltinColorId, ColorDef, FishPattern, PatternTuning } from "@/shared/fish/types";

import { aquariumPatternOf } from "./generated-pattern";
import type { InkPattern } from "./ink";

type NonCustomPattern = Exclude<FishPattern, { type: "custom" }>;
type SpecklePattern = Extract<NonCustomPattern, { type: "speckle" }>;

/** Soft-edged vertical/diagonal bands that trace the body contour — replaces zebra/caramelZebra/tiger's old hand-placed stripes. See `pigment.ts`'s `bandsPrimitives`. */
export interface BandsPattern extends PatternTuning {
  type: "bands";
  color: string;
  /** Number of bands across the mid-trunk. */
  count: number;
  /** Band half-width, as a fraction of body length. */
  width: number;
  /** Horizontal lean per band, in local units — 0 = vertical bars. */
  lean: number;
  /** How much narrower a band gets toward the tail, 0-1. */
  taper: number;
  /** "fork" splits the lower half of each band for a flame-stripe read (tiger); "none" is a plain bar. */
  breakStyle: "none" | "fork";
  /** Blur multiplier on the soft under-pass — higher reads softer-edged. */
  softness: number;
}

/** Scattered soft-edged 5-petal blossom clusters, plus a few lone drifting petals — sakura only. See `pigment.ts`'s `blossomPrimitives`. */
export interface BlossomPattern extends PatternTuning {
  type: "blossom";
  colors: string[];
  clusters: number;
  singles: number;
  petals?: number;
  /** Petal radius, as a fraction of body half-height. */
  radius: number;
}

export type AquariumPattern =
  | Exclude<NonCustomPattern, { type: "speckle" }>
  | (SpecklePattern & { clustered?: boolean })
  | BandsPattern
  | BlossomPattern
  | InkPattern;

export interface AquariumColorDef extends Omit<ColorDef, "pattern"> {
  pattern: AquariumPattern;
}

interface Override {
  /** Omit to keep the catalog's own pattern and only re-tone the palette. */
  pattern?: AquariumPattern;
  palette?: Partial<ColorDef["palette"]>;
}

// Keyed by `BuiltinColorId`, not `ColorId`: overrides exist to re-draw the six
// hand-authored `custom` varieties, and a generated breed never needs one (it
// emits this renderer's pattern vocabulary directly — see `aquariumColorDef`).
const OVERRIDES: Partial<Record<BuiltinColorId, Override>> = {
  zebra: {
    // From photos: ragged bars heaviest over the rear half, an inked face, and
    // black sweeping up the dorsal along its rays. The tail stays nearly white.
    pattern: {
      type: "ink",
      marks: [
        { kind: "bars", color: "#12141a", from: 0.3, to: 0.92, count: 7, width: 0.03, reach: 0.68 },
        { kind: "mottle", color: "#12141a", u: [0.55, 1], v: [0, 0.35], amount: 0.26 },
        { kind: "mottle", color: "#12141a", u: [-0.1, 0.24], v: [-0.1, 0.62], amount: 0.5 },
        { kind: "blot", color: "#12141a", u: 0.42, v: 0.9, ru: 0.05, rv: 0.07 },
      ],
      dorsal: {
        streaks: [
          { color: "#12141a", t: 0.06, width: 0.05, s: [0, 0.95] },
          { color: "#12141a", t: 0.42, width: 0.06, s: [0, 0.98] },
          { color: "#12141a", t: 0.78, width: 0.12, s: [0, 0.98] },
        ],
      },
      caudal: { streaks: [{ color: "#12141a", t: 0.42, width: 0.04, s: [0.05, 0.5] }] },
    },
    // The old all-white placeholder palette was fine only because the
    // 1,726 hand-drawn shapes WERE the fish's entire visual identity — a
    // procedural pattern needs a real body gradient underneath it.
    palette: {
      back: "#dfe4ea",
      mid: "#f4f7fa",
      belly: "#ffffff",
      fin: "#eceff3",
      finRay: "#9aa4ae",
    },
  },
  caramelZebra: {
    pattern: {
      type: "ink",
      marks: [
        {
          kind: "bars",
          color: "#2b1c0f",
          from: 0.3,
          to: 0.94,
          count: 7,
          width: 0.028,
          reach: 0.74,
        },
        { kind: "mottle", color: "#2b1c0f", u: [-0.1, 0.22], v: [-0.1, 0.45], amount: 0.26 },
      ],
      dorsal: {
        streaks: [
          { color: "#2b1c0f", t: 0.3, width: 0.05, s: [0, 0.8] },
          { color: "#2b1c0f", t: 0.75, width: 0.07, s: [0, 0.85] },
        ],
      },
    },
  },
  tiger: {
    // From photos: gold only on the back and flank, over a pale silvery belly;
    // coarse black bars that run together along the spine; dark face and tail.
    pattern: {
      type: "ink",
      marks: [
        {
          kind: "bars",
          color: "#17100c",
          from: 0.29,
          to: 0.95,
          count: 6,
          width: 0.042,
          reach: 0.8,
        },
        { kind: "mottle", color: "#17100c", u: [0.28, 1], v: [-0.1, 0.24], amount: 0.42 },
        { kind: "mottle", color: "#17100c", u: [-0.1, 0.25], v: [-0.1, 0.72], amount: 0.6 },
      ],
      dorsal: {
        streaks: [
          { color: "#17100c", t: 0.3, width: 0.07, s: [0, 0.75] },
          { color: "#17100c", t: 0.56, width: 0.07, s: [0, 0.92] },
          { color: "#17100c", t: 0.86, width: 0.1, s: [0, 0.98] },
        ],
      },
      caudal: {
        streaks: [
          { color: "#1b1420", t: 0.2, width: 0.2, s: [0.12, 1] },
          { color: "#1b1420", t: 0.52, width: 0.08, s: [0.08, 0.9] },
          { color: "#1b1420", t: 0.8, width: 0.2, s: [0.12, 1] },
        ],
      },
    },
    palette: {
      back: "#c46c0c",
      mid: "#f0a02a",
      belly: "#eadfd2",
      fin: "#dd9a26",
      finRay: "#6b3a0a",
    },
  },
  sakura: {
    pattern: {
      type: "blossom",
      colors: ["#f7a8b8", "#ffffff", "#ef6f6c"],
      clusters: 3,
      singles: 5,
      radius: 0.34,
    },
  },
  // From photos: a clean white fish with a tancho cap — scarlet from snout to
  // nape, black ink spilled over it — and only a few small blots elsewhere.
  // No bars: those belong to the zebra.
  sanke: {
    pattern: {
      type: "ink",
      marks: [
        { kind: "cap", color: "#e02416", to: 0.27, reach: 0.66 },
        { kind: "mottle", color: "#14151b", u: [-0.1, 0.26], v: [-0.1, 0.42], amount: 0.44 },
        { kind: "blot", color: "#14151b", u: 0.36, v: 0.84, ru: 0.05, rv: 0.08 },
        { kind: "blot", color: "#14151b", u: 0.64, v: 0.74, ru: 0.05, rv: 0.09 },
        { kind: "blot", color: "#14151b", u: 0.98, v: 0.42, ru: 0.05, rv: 0.16 },
      ],
      dorsal: { specks: { color: "#d8281c", amount: 0.2 } },
      caudal: { streaks: [{ color: "#14151b", t: 0.44, width: 0.05, s: [0, 0.38] }] },
    },
    palette: {
      back: "#e9ebf0",
      mid: "#fdfdff",
      belly: "#ffffff",
      fin: "#f1f1f5",
      finRay: "#a9adba",
    },
  },
  // Pure #000 leaves no room for shading, so the body rendered as a hole in
  // the water. A blue-black reads as black and still shows its form.
  black: {
    palette: {
      back: "#0c0d14",
      mid: "#191b25",
      belly: "#41454f",
      fin: "#12131b",
      finRay: "#05060a",
    },
  },
  electricBlue: {
    pattern: { type: "speckle", color: "#8fd8ff", spread: "body", metallic: true, clustered: true },
    palette: {
      back: "#0b2d63",
      mid: "#1e5fd0",
      belly: "#7fc4ff",
      fin: "#123a7a",
      finRay: "#061a3c",
    },
  },
};

/** Applies this renderer's pattern/palette overrides, if any, over a `catalog.ts` color def. Every other variety passes through unchanged. */
export function aquariumColorDef(def: ColorDef): AquariumColorDef {
  // A generated breed's rich pattern. Keyed off the ID, never off `def.pattern`
  // — by the time a def reaches here its pattern has already been downgraded,
  // so the id is the only signal left. `def` is spread FIRST and only
  // `pattern` replaced, because `bake-fish.ts` reads palette/rarity/shimmer off
  // the un-upgraded def while reading pattern off this one: the two views have
  // to agree on everything else or a fish is lit for one breed and painted as
  // another.
  if (isGeneratedColorId(def.id)) {
    const recipe = resolveRecipe(def.id);
    if (recipe) return { ...def, pattern: aquariumPatternOf(recipe) };
  }
  const override = OVERRIDES[def.id as BuiltinColorId];
  if (!override) return def as AquariumColorDef;
  return {
    ...def,
    pattern: override.pattern ?? (def.pattern as AquariumPattern),
    palette: override.palette ? { ...def.palette, ...override.palette } : def.palette,
  };
}

/** Convenience wrapper — `aquariumColorDef(getColorDef(id))`. */
export function getAquariumColorDef(id: BuiltinColorId): AquariumColorDef {
  return aquariumColorDef(getColorDef(id));
}
