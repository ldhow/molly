// EVERY tunable value behind the tank's background — every decor species'
// shape/size/colour ranges plus the water/substrate/bubble/layer look — in
// one place, in the same spirit as `@/shared/components/tank/tank-design.ts`
// for the 3D tank. Before this existed these were literals buried inside
// `scene/gen/*.ts` function bodies and a handful of `render/*.tsx` consts,
// and none of it could be tuned without editing code.
//
// This is the single source of truth every generator in `scene/gen/` and
// every consumer in `render/water.tsx` / `render/bubbles.tsx` /
// `render/scene-layers.tsx` reads at module scope — the same pattern
// `fish/body-profile.ts`/`fins.ts` already use, which is what lets
// `yarn aquarium:design`'s Shape tab mutate them in place for a live bake.
//
// `yarn aquarium:design`'s Scene tab overwrites this file (via
// `scripts/lib/scene-design-serialize.ts`). Everything in it is generated-
// shape config; don't add hand-written logic here or Save will eat it.
// Behavioural/algorithmic code belongs in the generator that consumes it —
// only the NUMBERS moved here, the "how this shape is built" comments stay
// in `scene/gen/*.ts` next to the math they explain.
//
// Changing a default is a real visual change: `yarn verify:aquarium`'s scene-
// composition checks (column occupancy, corridor, spaciousness, rule-of-
// thirds, asymmetry) will catch a composition that drifts too far.
//
// Dependency-free — plain data, no Skia/React/RN imports — so it can be
// imported by the Node verification/preview scripts and by the editor.

export interface DriftwoodDesign {
  darkColor: string;
  midColor: string;
  /** Lengthwise grain streak along one edge of each limb, screen-blended. */
  highlightColor: string;
  /** Soft dark rings marking where a branch once was — the seiryu-adjacent "character" of real driftwood. */
  knotColor: string;
  knotCountMin: number;
  knotCountRange: number;
  knotRadiusMin: number;
  knotRadiusRange: number;
  /** Soft dark pool where the trunk meets the substrate, multiply-blended. */
  contactShadowRadius: number;
  contactShadowStrength: number;
  heightMin: number;
  heightRange: number;
  baseWidthMin: number;
  baseWidthRange: number;
  /** Trunk tip width as a fraction of its base — dead wood ends blunt, never at a point. */
  tipFactor: number;
  /** Degrees, mostly upward (0 = +x/right, -90 = straight up). `mirror` flips which way a piece leans, not this. */
  headingBase: number;
  headingRange: number;
  /** Organic per-segment wander, degrees. */
  wanderDeg: number;
  trunkSegments: number;
  branchCountMin: number;
  branchCountRange: number;
  /** Fraction along the trunk spine where a branch forks off. */
  forkTMin: number;
  forkTRange: number;
  forkAngleMin: number;
  forkAngleRange: number;
  /** Branch length as a fraction of trunk height. */
  branchLenMin: number;
  branchLenRange: number;
  /** Branch base width as a fraction of the trunk's. */
  branchWidthFactor: number;
  branchSegments: number;
  /** Fraction along the trunk where the low (base-level) anchor sits. */
  lowAnchorT: number;
  lowAnchorAngleBase: number;
  lowAnchorAngleRange: number;
}

export interface AnubiasDesign {
  leafDarkColor: string;
  leafMidColor: string;
  /** How far `leafMidColor` is lightened toward white for the leaf tip, 0-1. */
  leafTipLighten: number;
  veinColor: string;
  /** Outward angle (degrees) when NOT mounted on driftwood — attached pieces inherit the anchor's angle instead. */
  unattachedBaseAngle: number;
  leafCountMin: number;
  leafCountRange: number;
  spreadBase: number;
  spreadRange: number;
  angleJitter: number;
  stemLenMin: number;
  stemLenRange: number;
  leafLenMin: number;
  leafLenRange: number;
  /** Leaf width as a fraction of leaf length. */
  leafWidthFactorMin: number;
  leafWidthFactorRange: number;
  /** Half-span of the rhizome stub each side of origin, and the initial bbox padding. */
  rhizomeSpan: number;
  /** How much the rhizome's far end tilts upward. */
  rhizomeTilt: number;
  rhizomeWidth: number;
  stemWidth: number;
  swayHeightFactor: number;
  /** Extra tilt, in degrees per step away from the rosette's centre — outer leaves hang over under their own weight. */
  droopPerLeaf: number;
}

export interface VallisneriaDesign {
  color1: string;
  color2: string;
  color3: string;
  bladeCountMin: number;
  bladeCountRange: number;
  heightMin: number;
  heightRange: number;
  leanBase: number;
  leanJitter: number;
  curveRange: number;
  /** Horizontal spacing between adjacent blades' bases. */
  bladeSpacing: number;
  widthMin: number;
  widthRange: number;
  swayHeightFactor: number;
}

export interface StemBushDesign {
  leafColor1: string;
  leafColor2: string;
  leafColor3: string;
  stemColor: string;
  stemCountMin: number;
  stemCountRange: number;
  angleSpreadBase: number;
  angleSpreadRange: number;
  stemLenMin: number;
  stemLenRange: number;
  leafLenMin: number;
  leafLenRange: number;
  /** Leaf width as a fraction of leaf length. */
  leafWidthFactor: number;
  swayHeightFactor: number;
  /** Stem height as a multiple of `stemLen*` — the stems carry leaves all the way up, so they stand taller than the old bare-stalk version. */
  heightFactor: number;
  /** Distance between leaf pairs along the stem, as a multiple of leaf length. Under ~0.5 the pairs merge into a solid column. */
  nodeSpacing: number;
}

export interface SeiryuStoneDesign {
  darkColor: string;
  midColor: string;
  lightColor: string;
  widthMin: number;
  widthRange: number;
  heightMin: number;
  heightRange: number;
  vertexCountMin: number;
  vertexCountRange: number;
  /** Radius jitter around 1.0 — how angular/irregular the silhouette reads. */
  jitterMin: number;
  jitterRange: number;
  /** How many vertical planes the front face is cut into, beyond the first. */
  facetCountMin: number;
  facetCountRange: number;
  /** The bright chip line along the lit edge of the bevel. */
  seamColor: string;
  /** Corner rounding as a fraction of the stone's smaller dimension — near 0 is cut stone, ~0.2 is water-worn. */
  roundness: number;
  /** Most silhouette edges one bevel facet may span. Higher = fewer, broader cuts. */
  facetSpan: number;
  mossColor: string;
  /** Chance each crown vertex carries a moss tuft, 0-1. */
  mossAmount: number;
}

export interface SubstrateMoundDesign {
  topColor: string;
  bottomColor: string;
  widthMin: number;
  widthRange: number;
  heightMin: number;
  heightRange: number;
  vertexCountMin: number;
  vertexCountRange: number;
  jitterMin: number;
  jitterRange: number;
}

export interface PebblesDesign {
  color1: string;
  color2: string;
  color3: string;
  highlightColor: string;
  countMin: number;
  countRange: number;
  spreadMin: number;
  spreadRange: number;
  radiusMin: number;
  radiusRange: number;
}

export interface KelpDesign {
  color1: string;
  color2: string;
  color3: string;
  frondCountMin: number;
  frondCountRange: number;
  /**
   * Tall on purpose: `compose.ts`'s `sizeFactorFor` clamps to as low as 0.6
   * on a narrow phone canvas (reference width 700), so these numbers are
   * chosen POST-clamp to actually reach near the top of frame — don't tune
   * against the raw value.
   */
  heightMin: number;
  heightRange: number;
  leanMin: number;
  leanRange: number;
  curveMin: number;
  curveRange: number;
  /** Wide on purpose — at narrow widths these read as reeds indistinguishable from vallisneria. */
  widthMin: number;
  widthRange: number;
  swayHeightFactor: number;
  /** Half-waves a frond snakes through over its height. */
  wavesMin: number;
  wavesRange: number;
  /** Side-to-side swing as a multiple of the frond's own width. */
  waveAmp: number;
}

export interface BloomDesign {
  petalColor1: string;
  petalColor2: string;
  petalColor3: string;
  stemColor: string;
  /**
   * Kept deliberately small and placed at the bottom corners — this is a
   * punctuation mark in the composition, not a mass. Growing it fights the
   * "clear centre" / left-right-asymmetry invariants `verify-aquarium.ts`
   * enforces.
   */
  stemCountMin: number;
  stemCountRange: number;
  angleSpreadBase: number;
  angleSpreadRange: number;
  stemLenMin: number;
  stemLenRange: number;
  petalRadiusMin: number;
  petalRadiusRange: number;
  petalCount: number;
  swayHeightFactor: number;
}

export interface CabombaDesign {
  stalkColor: string;
  leafletColor1: string;
  leafletColor2: string;
  leafletColor3: string;
  stalkCountMin: number;
  stalkCountRange: number;
  heightMin: number;
  heightRange: number;
  leanBase: number;
  leanJitter: number;
  curveRange: number;
  /** Horizontal spacing between adjacent stalks' bases. */
  stalkSpacing: number;
  stalkWidthMin: number;
  stalkWidthRange: number;
  leafletLenMin: number;
  leafletLenRange: number;
  swayHeightFactor: number;
}

export interface SwordDesign {
  leafDarkColor: string;
  leafMidColor: string;
  /** How far `leafMidColor` is lightened toward white for the leaf tip, 0-1. */
  leafTipLighten: number;
  veinColor: string;
  leafCountMin: number;
  leafCountRange: number;
  spreadMin: number;
  spreadRange: number;
  angleJitter: number;
  leafLenMin: number;
  leafLenRange: number;
  /** Leaf width as a fraction of leaf length. */
  leafWidthFactorMin: number;
  leafWidthFactorRange: number;
  droopMin: number;
  droopRange: number;
  swayHeightFactor: number;
}

export interface CarpetDesign {
  leafColor1: string;
  leafColor2: string;
  leafColor3: string;
  clumpCountMin: number;
  clumpCountRange: number;
  leafRadiusMin: number;
  leafRadiusRange: number;
  /** Half-width the clumps scatter across, before `scale`. */
  spreadMin: number;
  spreadRange: number;
  /** Kept low on purpose — a carpet plant hugs the substrate, it doesn't compete with mid/front decor for silhouette height. */
  heightMax: number;
}

export interface RotalaDesign {
  leafColor1: string;
  leafColor2: string;
  leafColor3: string;
  stemColor: string;
  stemCountMin: number;
  stemCountRange: number;
  angleSpreadBase: number;
  angleSpreadRange: number;
  stemLenMin: number;
  stemLenRange: number;
  leafLenMin: number;
  leafLenRange: number;
  /** Leaf width as a fraction of leaf length. */
  leafWidthFactor: number;
  swayHeightFactor: number;
  /** Stem height as a multiple of `stemLen*` — the stems carry leaves all the way up, so they stand taller than the old bare-stalk version. */
  heightFactor: number;
  /** Distance between leaf pairs along the stem, as a multiple of leaf length. Under ~0.5 the pairs merge into a solid column. */
  nodeSpacing: number;
}

export interface SceneDesign {
  species: {
    driftwood: DriftwoodDesign;
    anubias: AnubiasDesign;
    vallisneria: VallisneriaDesign;
    stemBush: StemBushDesign;
    seiryuStone: SeiryuStoneDesign;
    /** Background boulders — same shape code as `seiryuStone`, taller/rounder profile. See gen/rock.ts. */
    boulder: SeiryuStoneDesign;
    substrateMound: SubstrateMoundDesign;
    pebbles: PebblesDesign;
    kelp: KelpDesign;
    bloom: BloomDesign;
    cabomba: CabombaDesign;
    sword: SwordDesign;
    carpet: CarpetDesign;
    rotala: RotalaDesign;
  };
  /**
   * Scene-wide key light, as a direction in each piece's LOCAL space (+y
   * down, so a light from above is negative y). Every generator that shades
   * across a form must read this rather than choosing its own: decor lit from
   * inconsistent directions reads worse than decor that is uniformly flat.
   * Matches the god-ray shafts in `core/sksl/water.ts`, which lean down-right
   * from the surface — so the light arrives from up and slightly left.
   */
  lighting: {
    dirX: number;
    dirY: number;
    /** How far the shaded edge drops below the base colour, 0-1. */
    formDarken: number;
    /** How far the lit edge rises above it, 0-1. Deliberately smaller than `formDarken` — a blown highlight reads as plastic. */
    formLighten: number;
  };
  /**
   * Scene-wide contact shadow — the pool where a piece meets the substrate.
   * `driftwood` keeps its own `contactShadowRadius`/`Strength` (tuned before
   * this existed); everything else reads these. See `gen/ground.ts`.
   */
  contact: {
    /** Multiplier on each piece's own footprint half-width. Not an absolute radius — a boulder and a grass tuft must not get the same pool. */
    radiusFactor: number;
    /** Peak darkness at the centre, 0-1. */
    strength: number;
    /** Ellipse y/x ratio — the substrate is seen at a shallow angle, so this stays well under 1. */
    squash: number;
  };
  water: { top: string; mid: string; bottom: string };
  substrate: {
    top: string;
    bottom: string;
    /** Per-pixel luminance jitter, 0-1 — sand grain. */
    grainStrength: number;
    /** Fraction of cells holding a darker grit speck, 0-1. */
    speckleDensity: number;
    speckleColor: string;
  };
  bubbles: { count: number; spriteSize: number };
  layers: {
    opacityFar: number;
    opacityBack: number;
    opacityMid: number;
    opacityFront: number;
    /** How far a swaying piece leans with the shared tank current, on top of its own faster individual flutter. */
    currentLean: number;
    /** Autonomous horizontal drift camera — px at `parallaxFront` (factor 1). */
    parallaxAmplitude: number;
    parallaxPeriodSec: number;
    /** Per-layer fraction of `parallaxAmplitude` actually applied — smaller for farther layers. */
    parallaxFar: number;
    parallaxBack: number;
    parallaxBackMid: number;
    parallaxMid: number;
    parallaxFrontMid: number;
    parallaxFront: number;
    parallaxFrontMost: number;
  };
}

export const DEFAULT_SCENE_DESIGN: SceneDesign = {
  species: {
    driftwood: {
      // Red-brown, not neutral brown: the reference's defining hardscape is
      // a tangle of maroon submerged roots, and it's the one warm note in an
      // otherwise all-green frame.
      darkColor: "#3a2218",
      midColor: "#7a4a33",
      highlightColor: "#a9764f",
      knotColor: "#241510",
      knotCountMin: 1,
      knotCountRange: 2,
      knotRadiusMin: 2.2,
      knotRadiusRange: 1.6,
      contactShadowRadius: 1.1,
      contactShadowStrength: 0.32,
      heightMin: 125,
      heightRange: 70,
      // Thickened ~1.7x: at background scale the old 15-22px trunk rendered
      // as twigs once `sizeFactorFor`'s 0.6 clamp was applied. A sunken log
      // needs mass to read as a log rather than a stick.
      baseWidthMin: 34,
      baseWidthRange: 14,
      tipFactor: 0.46,
      headingBase: -70,
      headingRange: 30,
      wanderDeg: 18,
      trunkSegments: 6,
      branchCountMin: 2,
      branchCountRange: 2,
      forkTMin: 0.35,
      forkTRange: 0.45,
      forkAngleMin: 35,
      forkAngleRange: 35,
      branchLenMin: 0.35,
      branchLenRange: 0.3,
      branchWidthFactor: 0.74,
      branchSegments: 4,
      lowAnchorT: 0.15,
      lowAnchorAngleBase: -100,
      lowAnchorAngleRange: 40,
    },
    anubias: {
      leafDarkColor: "#206130",
      leafMidColor: "#3d984b",
      leafTipLighten: 0.2,
      veinColor: "#12361b",
      unattachedBaseAngle: -90,
      leafCountMin: 3,
      leafCountRange: 3,
      spreadBase: 18,
      spreadRange: 8,
      angleJitter: 10,
      stemLenMin: 10,
      stemLenRange: 6,
      leafLenMin: 30,
      leafLenRange: 22,
      leafWidthFactorMin: 0.5,
      leafWidthFactorRange: 0.14,
      rhizomeSpan: 6,
      rhizomeTilt: 1,
      rhizomeWidth: 4,
      stemWidth: 1.4,
      swayHeightFactor: 14,
      droopPerLeaf: 9,
    },
    vallisneria: {
      color1: "#3a854b",
      color2: "#2f723f",
      color3: "#439a5b",
      bladeCountMin: 4,
      bladeCountRange: 3,
      heightMin: 180,
      heightRange: 140,
      leanBase: 4,
      leanJitter: 6,
      curveRange: 26,
      bladeSpacing: 7,
      widthMin: 7,
      widthRange: 4,
      swayHeightFactor: 90,
    },
    stemBush: {
      leafColor1: "#297139",
      leafColor2: "#3d984b",
      leafColor3: "#206130",
      stemColor: "#12361b",
      stemCountMin: 4,
      stemCountRange: 3,
      angleSpreadBase: 14,
      angleSpreadRange: 6,
      stemLenMin: 34,
      stemLenRange: 40,
      leafLenMin: 13,
      leafLenRange: 9,
      leafWidthFactor: 0.62,
      swayHeightFactor: 24,
      heightFactor: 1.5,
      nodeSpacing: 0.62,
    },
    seiryuStone: {
      darkColor: "#393632",
      midColor: "#5a554f",
      lightColor: "#857f79",
      widthMin: 92,
      widthRange: 58,
      heightMin: 60,
      heightRange: 42,
      vertexCountMin: 8,
      vertexCountRange: 4,
      jitterMin: 0.78,
      jitterRange: 0.44,
      facetCountMin: 1,
      facetCountRange: 2,
      seamColor: "#e1deda",
      roundness: 0.07,
      facetSpan: 2,
      mossColor: "#5f9a4a",
      mossAmount: 0.45,
    },
    // Background boulder: TALLER than wide (the reverse of seiryuStone's
    // ~1.5:1 slab), rounder (more vertices, less jitter) and much larger, so
    // a few of them behind the fish read as a lake bed you could swim into
    // rather than gravel. Colour is a touch cooler and flatter than the
    // accent stone — distance desaturates, and these sit under the far
    // layer's 0.45 opacity anyway.
    boulder: {
      // Atmospheric perspective, baked into the palette: distance both
      // DARKENS and tints toward the medium between you and the object, so
      // these are a desaturated green-grey rather than the accent stone's
      // neutral grey. Layer opacity alone doesn't do it — grey at 45% over
      // green still reads as a bright grey object seen through water, which
      // is what made the first attempt look like a lit mountain range
      // standing in front of the tank instead of rock receding into it.
      darkColor: "#2b3531",
      midColor: "#3e4b45",
      lightColor: "#55635b",
      widthMin: 190,
      widthRange: 120,
      heightMin: 210,
      heightRange: 150,
      // More vertices + less jitter = a rounded, water-worn silhouette
      // instead of the accent stone's sharp facets.
      vertexCountMin: 16,
      vertexCountRange: 6,
      jitterMin: 0.9,
      jitterRange: 0.14,
      facetCountMin: 2,
      facetCountRange: 3,
      // Barely-there seams: a crisp bright seam line is a near-field detail
      // cue and fights the whole point of this profile.
      seamColor: "#7d8a82",
      roundness: 0.2,
      facetSpan: 3,
      mossColor: "#4c7f50",
      mossAmount: 0.6,
    },
    substrateMound: {
      topColor: "#96875f",
      bottomColor: "#8a7a5c",
      widthMin: 260,
      widthRange: 140,
      heightMin: 34,
      heightRange: 20,
      vertexCountMin: 10,
      vertexCountRange: 3,
      jitterMin: 0.94,
      jitterRange: 0.12,
    },
    pebbles: {
      color1: "#6b6258",
      color2: "#544c43",
      color3: "#7a7168",
      highlightColor: "#9a9186",
      countMin: 4,
      countRange: 4,
      spreadMin: 60,
      spreadRange: 40,
      radiusMin: 5,
      radiusRange: 6,
    },
    kelp: {
      color1: "#2c6a45",
      color2: "#235a3d",
      color3: "#37794a",
      frondCountMin: 3,
      frondCountRange: 2,
      heightMin: 560,
      heightRange: 260,
      leanMin: 14,
      leanRange: 30,
      curveMin: 10,
      curveRange: 26,
      widthMin: 30,
      widthRange: 16,
      swayHeightFactor: 150,
      wavesMin: 2.4,
      wavesRange: 1.4,
      waveAmp: 0.6,
    },
    bloom: {
      petalColor1: "#d98ac4",
      petalColor2: "#c377d8",
      petalColor3: "#e79ec6",
      stemColor: "#3a7342",
      stemCountMin: 3,
      stemCountRange: 3,
      angleSpreadBase: 15,
      angleSpreadRange: 9,
      stemLenMin: 16,
      stemLenRange: 16,
      petalRadiusMin: 3.4,
      petalRadiusRange: 1.6,
      petalCount: 5,
      swayHeightFactor: 14,
    },
    cabomba: {
      stalkColor: "#27522c",
      leafletColor1: "#3b853f",
      leafletColor2: "#4ea856",
      leafletColor3: "#2f723a",
      stalkCountMin: 3,
      stalkCountRange: 3,
      heightMin: 170,
      heightRange: 140,
      leanBase: 4,
      leanJitter: 6,
      curveRange: 22,
      stalkSpacing: 6,
      stalkWidthMin: 2.2,
      stalkWidthRange: 0.8,
      leafletLenMin: 10,
      leafletLenRange: 6,
      swayHeightFactor: 110,
    },
    sword: {
      leafDarkColor: "#164e22",
      leafMidColor: "#4aab5a",
      leafTipLighten: 0.22,
      veinColor: "#0f3618",
      leafCountMin: 5,
      leafCountRange: 4,
      spreadMin: 10,
      spreadRange: 4,
      angleJitter: 8,
      leafLenMin: 70,
      leafLenRange: 40,
      leafWidthFactorMin: 0.2,
      leafWidthFactorRange: 0.07,
      droopMin: 6,
      droopRange: 10,
      swayHeightFactor: 20,
    },
    carpet: {
      leafColor1: "#4b9a4c",
      leafColor2: "#3c8644",
      leafColor3: "#5ea654",
      clumpCountMin: 13,
      clumpCountRange: 5,
      leafRadiusMin: 3.4,
      leafRadiusRange: 2.6,
      spreadMin: 58,
      spreadRange: 26,
      heightMax: 16,
    },
    rotala: {
      leafColor1: "#c25a4a",
      leafColor2: "#a84332",
      leafColor3: "#d97b5f",
      stemColor: "#7a2e22",
      stemCountMin: 3,
      stemCountRange: 3,
      angleSpreadBase: 12,
      angleSpreadRange: 5,
      stemLenMin: 30,
      stemLenRange: 34,
      leafLenMin: 11,
      leafLenRange: 8,
      leafWidthFactor: 0.5,
      swayHeightFactor: 22,
      heightFactor: 1.9,
      nodeSpacing: 0.58,
    },
  },
  lighting: { dirX: -0.45, dirY: -0.89, formDarken: 0.3, formLighten: 0.16 },
  contact: { radiusFactor: 1.15, strength: 0.34, squash: 0.3 },
  // Freshwater-pond palette, not a tropical marine one — the whole scene is
  // aimed at the soft, hand-illustrated "cozy pond" look (Pondlife and that
  // genre) rather than the saturated cartoon reef `scene.png` still shows.
  //
  // Three things carry that read, and they're easy to undo by accident:
  //   - GREEN, not cyan. A pond is algal water over silt; the original top
  //     stop (#2f86ab) was a reef blue, and the first pass at this only got
  //     as far as teal (#7ac8b6) — still a saltwater colour. The reference
  //     is frankly green, warm and golden near the surface.
  //   - LOW top-to-bottom contrast. A pond is shallow, so the bottom stop is
  //     a readable deep teal, NOT the old near-black (#08202e). That darkness
  //     bought depth in a deep-tank look and fights a shallow one.
  //   - Nothing fully saturated. Every plant green below is pulled ~15% out
  //     of saturation and rotated toward yellow-green; hardscape is warmed
  //     off blue-grey. Storybook art reads soft because its palette is soft,
  //     not because its edges are.
  water: { top: "#74c9a4", mid: "#2f9280", bottom: "#14544e" },
  substrate: {
    // Muddier and darker than a tank's play sand — a pond bottom is silt
    // and leaf litter, and a bright sand strip under a dim green background
    // reads as the floor of a lit glass box.
    top: "#8a7a5c",
    bottom: "#584c39",
    grainStrength: 0.04,
    speckleDensity: 0.1,
    speckleColor: "#5a4d38",
  },
  bubbles: { count: 14, spriteSize: 28 },
  layers: {
    opacityFar: 0.45,
    opacityBack: 0.7,
    opacityMid: 1,
    opacityFront: 1,
    currentLean: 0.05,
    parallaxAmplitude: 14,
    parallaxPeriodSec: 48,
    parallaxFar: 0.15,
    parallaxBack: 0.35,
    parallaxBackMid: 0.5,
    parallaxMid: 0.65,
    parallaxFrontMid: 0.825,
    parallaxFront: 1,
    parallaxFrontMost: 1,
  },
};
