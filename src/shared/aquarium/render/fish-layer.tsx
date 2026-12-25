"use no memo"; // Reads/writes Reanimated SharedValues from `useV2Swim`, and
// a mutable module-level bake/effect cache handle — the same pattern (and
// the same reason) as `fish-3d.tsx`'s "use no memo" pragma: React Compiler
// can't verify these are safe to memoise across renders.
//
// Alive fish render through the spine-warp shader (`core/sksl/warp.ts`) so
// the whole body/fin/tail silhouette bends as one piece while swimming. If
// the runtime refuses to compile the effect (`getWarpEffect` returns null —
// shouldn't happen, but see its doc comment), this degrades to the plain
// rigid `<Image>` Phase 1 shipped, matching `fish-picture.ts`'s
// `FISH_RENDER_MODE` degradation contract. Dead fish never animate (a
// corpse doesn't swim), so they always use the rigid path.

import {
  ColorMatrix,
  FilterMode,
  Group,
  ImageShader,
  MipmapMode,
  Paint,
  Rect,
  Shader,
  Skia,
  Image as SkiaImage,
  type Matrix4,
  type Transforms3d,
  type Uniforms,
} from "@shopify/react-native-skia";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { PixelRatio } from "react-native";
import {
  runOnJS,
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import { sandHeightFor } from "@/shared/constants/tank";
import type { FishTraits, LifeStage } from "@/shared/fish/types";

import type { BakedArt } from "../core/bake";
import { getWarpEffect } from "../core/sksl/warp";
import { buildFishAnatomy } from "../fish/anatomy";
import { densityAwareDpr } from "../fish/bake-fish";
import { finPivotsFor } from "../fish/fin-secondary";
import {
  CAUDAL_FIN_AMP_MAX,
  CAUDAL_LAG_RAD,
  FIN_FLUTTER_MAX,
  FLUTTER_K,
  PEC_FIN_AMP_MAX,
  PEC_PHASE_OFFSET,
  SPINE_AMP_MAX,
  SPINE_AMP_MIN,
  SPINE_K,
  SPINE_PAD,
  TAIL_SQUASH_MAX,
  type FinPivot,
} from "../fish/spine";
import type { SceneLayer } from "../scene/types";
import { biasedDepthRange, personalityFor } from "../sim/personality";
import { Z_MAX } from "../sim/swim";
import { useV2Swim, type RoamArea, type V2WanderBox } from "../sim/use-v2-swim";
import { DEAD_GRAYSCALE_MATRIX, DEAD_OPACITY } from "./dead-fish";
import { getCachedFish } from "./fish-cache";

function lerp(a: number, b: number, t: number): number {
  "worklet"; // called from inside WarpedBody's useDerivedValue (UI thread), not
  // just the plain render body — unlike the old fish-sprite.tsx's identical
  // helper, which only ever ran on the JS thread. Without this directive the
  // Worklets runtime treats it as a remote (JS-only) function and throws on
  // any synchronous UI-thread call.
  return a + (b - a) * t;
}

export interface FishLayerProps {
  traits: FishTraits;
  stage: LifeStage;
  status: "alive" | "dead";
  bounds: { width: number; height: number };
  /** Where swimmers may go when that isn't all of `bounds`, tank mode only. See `roamFor` in aquarium-canvas.tsx. */
  roam?: RoamArea;
  /** Final render scale (life stage x any session growth), BEFORE `AQUARIUM_FISH_SCALE`. */
  scale: number;
  /** Stable per-fish value in [0,1). */
  seed: number;
  mode?: "tank" | "center";
  /** [0,1) depth cue, tank mode only — see tank-canvas.tsx's `depthOf`. */
  depth?: number;
  /** Depth band, tank mode only — see aquarium-canvas.tsx's `bandOf`. Narrows the wander box for "front". */
  band?: SceneLayer;
  /**
   * Apply the tank-mode `AQUARIUM_FISH_SCALE` shrink even in `mode="center"`
   * — for a growing fish that wants the wander box/framing of
   * "center" (stays clear of the clock/button UI) but the same on-screen
   * proportions a tank-mode fish of the same `scale` would have, not the
   * unshrunk "hero" size a result-sheet reveal wants. No effect in
   * `mode="tank"`, which already always shrinks.
   */
  shrinkToTankScale?: boolean;
}

/**
 * Tank-mode-only shrink so the tank reads as roomier — real aquascape decor
 * and fish are nowhere near 30-45% of the tank's width, which is what the
 * unscaled bake was drawing at. Session/result-sheet `mode="center"` is
 * unaffected by default: that fish IS the focal element, not a inhabitant of
 * a wider scene — see `shrinkToTankScale` above for the opt-in exception.
 * Never touch the shared `TANK_FISH_SCALE` constant — the legacy 2D renderer
 * still uses it.
 *
 * Dropped 0.6 -> 0.46 for the pond look: scale is relative, so the cheapest
 * way to make the scene read as a large body of water is to make its
 * inhabitants small against it. Paired with the deliberately oversized
 * background mass in `themes/nature-scape.ts` — change one without the other
 * and the scene just looks mis-scaled rather than roomy. Keep this in step
 * with `creature-layer.tsx`'s `AQUARIUM_CREATURE_SCALE`.
 */
const AQUARIUM_FISH_SCALE = 0.46;

/** Upper bound on `scale × AQUARIUM_FISH_SCALE` (or unscaled in center mode) — feeds bake DPR so the largest fish stays crisp without over-baking the common case. */
const MAX_RENDER_SCALE_TANK = 1.2 * AQUARIUM_FISH_SCALE;
const MAX_RENDER_SCALE_CENTER = 1.2;

/**
 * Minimum on-screen width fraction at edge-on (`yaw = ±π/2`) — a hard floor
 * baked into the perspective matrix `M`, not a yaw clamp. Clamping yaw
 * plateaus visibly; floored width keeps the turn's rotation honest while
 * the silhouette (full dorsal, full caudal fan, the eye) stays readable
 * through the thinnest part of a turn.
 */
const EDGE_ON_MIN_WIDTH = 0.3;

/**
 * Foreshortening as a ratio of on-screen fish length rather than a bare
 * pixel constant — a fixed `perspective(550)` shrinks with the fish (13%
 * foreshortening pre-2D-V2-scale, 8% at `AQUARIUM_FISH_SCALE`) and stops
 * reading exactly when scale drops. `q = sin(yaw) / (PERSPECTIVE_RATIO *
 * onScreenWidth)` gives ±23% at 90° regardless of render scale, and
 * `|q·x| ≤ 1/(2·RATIO) = 0.227 < 1` keeps `w` from ever crossing zero.
 */
const PERSPECTIVE_RATIO = 2.2;

/**
 * Render-only screen-space arc during a wall-turn ("update 2d fish v2"
 * plan, Part C): `roll` is already a smoothed, signed, turn-rate-derived
 * commitment to the turn (see `sim/swim.ts`), previously driving only a
 * barely-visible banking squash — reusing it here as an on-screen
 * `translateY` term turns the old decelerate-pause-reverse cusp at a wall
 * into a rounded hook, without adding parallel state. 30 px/rad: confirmed
 * via `scripts/verify-aquarium.ts`'s swim trace that ~90%+ of actively-
 * turning steps (both current on and off) produce an on-screen arc past the
 * 8px visibility floor. Re-check that trace if this changes, and eyeball
 * `yarn aquarium:preview`'s wall-turn strip (`scripts/aquarium-preview.ts`)
 * for how it actually reads.
 */
const ARC_GAIN_PX_PER_RAD = 30;

/**
 * Static body-bend-into-the-turn gain, in `bendAmp` units (same scale as
 * `SPINE_AMP_MIN`/`MAX`) per radian of `roll`. 8 (not a rounder or larger
 * number) because `scripts/verify-aquarium.ts`'s sweep measured that a
 * higher gain (12 was the original guess) pushes `balloon/round/sailfin` —
 * already the tightest combo before this term existed — past both the
 * round-trip tolerance and `SPINE_PAD`'s budget; 8 is the largest gain that
 * stays within a re-measured, still-documented budget (see `SPINE_PAD` in
 * spine.ts and `ROUND_TRIP_TOLERANCE_PX` in verify-aquarium.ts). Re-run
 * `npm run verify:aquarium` after changing this.
 */
const TURN_BEND_GAIN_PX_PER_RAD = 8;

/** Peak brightness swing of the sheen that travels down the flank with each stroke. */
const SHEEN_MAX = 0.14;

/** Body-edge and tail landmarks the membrane ripple needs — see `spine.ts`'s `MembraneParams`. */
interface MembraneFrame {
  tailX: number;
  tailLen: number;
  topEdge: number;
  bottomEdge: number;
}

interface WarpedBodyProps {
  baked: BakedArt;
  phaseOffset: number;
  beatPhase: SharedValue<number>;
  speedNorm: SharedValue<number>;
  effort: SharedValue<number>;
  yaw: SharedValue<number>;
  /** Turn-commitment scalar driving the body-bend term below — see `ARC_GAIN_PX_PER_RAD`'s doc comment. */
  roll: SharedValue<number>;
  /** Pectoral near/far + caudal hub/radius, for the independent secondary rotation below — see `fish/fin-secondary.ts`. */
  pivots: { pecNear: FinPivot; pecFar: FinPivot; caudal: FinPivot };
  membrane: MembraneFrame;
}

/** The swim-bend body: a padded rect, warped through the fish's own baked texture. */
function WarpedBody({
  baked,
  phaseOffset,
  beatPhase,
  speedNorm,
  effort,
  yaw,
  roll,
  pivots,
  membrane,
}: WarpedBodyProps) {
  const effect = getWarpEffect(Skia);
  const imageRect = Skia.XYWHRect(
    baked.bounds.x,
    baked.bounds.y,
    baked.bounds.width,
    baked.bounds.height,
  );

  const uniforms = useDerivedValue<Uniforms>(() => {
    // Edge-on, the warp's local-y displacement reads as a thin sliver
    // waving up/down instead of a head-on tail sweeping side to side —
    // damp it there; fish-layer.tsx's translateX wobble pays the motion
    // back as a horizontal shimmy instead.
    const edgeOnDamp = lerp(0.35, 1, Math.abs(Math.cos(yaw.value)));
    const speed = Math.min(1, speedNorm.value);
    const phaseNow = beatPhase.value + phaseOffset;
    // Tail and body follow EFFORT, not speed: a coasting fish is still moving
    // fast but its tail has gone quiet.
    const drive = 0.3 * speed + 0.7 * effort.value;
    const finDamp = lerp(0.3, 1, drive) * edgeOnDamp;
    // Pectorals do the opposite. A hovering molly holds station by sculling
    // them; under way it tucks them in.
    const scull = PEC_FIN_AMP_MAX * lerp(1, 0.45, drive) * edgeOnDamp;
    const scullPhase = phaseNow * 1.5 + PEC_PHASE_OFFSET;
    const pecNearAmp = scull * Math.sin(scullPhase);
    const pecFarAmp = scull * Math.sin(scullPhase + Math.PI);
    const caudalAmp = CAUDAL_FIN_AMP_MAX * Math.sin(phaseNow - CAUDAL_LAG_RAD) * finDamp;
    // Shortest when the tail crosses the midline, where it moves fastest.
    const sweep = Math.cos(phaseNow - SPINE_K);
    const squash = TAIL_SQUASH_MAX * sweep * sweep * lerp(0.35, 1, drive) * edgeOnDamp;
    // The warp runs in pre-mirror local space, but `liveTransform`'s `w`
    // mirrors nose-right fish (w < 0 exactly when cos(yaw) >= 0 — see that
    // derivation below). Without correcting for it, the same signed
    // `roll`-driven bend would curl the tail into the turn for one facing
    // and away from it for the other; `roll`'s only other consumer
    // (`Math.cos(roll)`) is sign-independent, so this was never exercised
    // before. Unlike `ampScale`, deliberately NOT scaled by `edgeOnDamp` —
    // that damping exists because the OSCILLATING wave misreads edge-on,
    // but this static bend is most needed exactly there, mid-turn.
    const mirrorSign = Math.cos(yaw.value) >= 0 ? -1 : 1;
    const bendAmp = roll.value * TURN_BEND_GAIN_PX_PER_RAD * mirrorSign;
    return {
      boundsX: baked.bounds.x,
      boundsWidth: baked.bounds.width,
      ampScale: lerp(SPINE_AMP_MIN, SPINE_AMP_MAX, drive) * edgeOnDamp,
      k: SPINE_K,
      phase: phaseNow,
      bendAmp,
      pecNearHub: [
        pivots.pecNear.x,
        pivots.pecNear.n,
        pivots.pecNear.radiusX,
        pivots.pecNear.radiusN,
      ],
      pecFarHub: [pivots.pecFar.x, pivots.pecFar.n, pivots.pecFar.radiusX, pivots.pecFar.radiusN],
      caudalHub: [pivots.caudal.x, pivots.caudal.n, pivots.caudal.radiusX, pivots.caudal.radiusN],
      pecNearAmp,
      pecFarAmp,
      caudalAmp,
      tail: [membrane.tailX, membrane.tailLen, squash, SHEEN_MAX * lerp(0.4, 1, drive)],
      // Never fully still: fins drift in the current even at rest.
      flutter: [
        membrane.topEdge,
        membrane.bottomEdge,
        FIN_FLUTTER_MAX * lerp(0.55, 1, drive),
        FLUTTER_K,
      ],
    };
  });

  if (!effect) {
    return <SkiaImage image={baked.image} rect={imageRect} fit="fill" />;
  }

  const padded = Skia.XYWHRect(
    baked.bounds.x - SPINE_PAD,
    baked.bounds.y - SPINE_PAD,
    baked.bounds.width + SPINE_PAD * 2,
    baked.bounds.height + SPINE_PAD * 2,
  );
  return (
    <Rect rect={padded}>
      <Shader source={effect} uniforms={uniforms}>
        <ImageShader
          image={baked.image}
          rect={imageRect}
          fit="fill"
          tx="decal"
          ty="decal"
          sampling={{ filter: FilterMode.Linear, mipmap: MipmapMode.Linear }}
        />
      </Shader>
    </Rect>
  );
}

export const FishLayer = memo(function FishLayer({
  traits,
  stage,
  status,
  bounds,
  roam,
  scale: baseScale,
  seed,
  mode = "tank",
  depth,
  band,
  shrinkToTankScale = false,
}: FishLayerProps) {
  const dead = status === "dead";
  const hasDepth = mode === "tank" && depth !== undefined;
  const phase = seed * Math.PI * 2;

  const shrink = mode === "tank" || shrinkToTankScale;
  const scale = shrink ? baseScale * AQUARIUM_FISH_SCALE : baseScale;

  const dpr = densityAwareDpr(
    PixelRatio.get(),
    shrink ? MAX_RENDER_SCALE_TANK : MAX_RENDER_SCALE_CENTER,
  );
  const baked = getCachedFish(traits, stage, dpr);

  // Crossfade the previous stage's bake into this one when `stage` advances
  // (egg -> fry -> juvenile -> adult on the session screen) instead of the
  // hard pop swapping `baked` above would otherwise produce. A no-op
  // wherever `stage` never changes across renders — every tank-mode alive
  // fish is always `"adult"` (see `use-owned-fish.ts`), so this only ever
  // fires for the live session-screen fish.
  const prevStageRef = useRef(stage);
  const [transitionFrom, setTransitionFrom] = useState<BakedArt | null>(null);
  const crossfade = useSharedValue(1);
  useEffect(() => {
    if (prevStageRef.current === stage) return;
    const prevBaked = getCachedFish(traits, prevStageRef.current, dpr);
    prevStageRef.current = stage;
    if (!prevBaked) return;
    setTransitionFrom(prevBaked);
    crossfade.value = 0;
    crossfade.value = withTiming(1, { duration: 600 }, (finished) => {
      if (finished) runOnJS(setTransitionFrom)(null);
    });
  }, [stage, traits, dpr, crossfade]);
  const fadeIn = useDerivedValue(() => crossfade.value);
  const fadeOut = useDerivedValue(() => 1 - crossfade.value);

  // Fin secondary motion pivots — pure geometry (no rasterizing), cheap
  // enough to recompute whenever `traits` changes at all rather than fight
  // the linter over which of its fields actually affect fin shape.
  const { pivots, membrane } = useMemo(() => {
    const { fins, landmarks } = buildFishAnatomy(traits);
    const { x, width } = fins.caudal.bbox;
    return {
      pivots: finPivotsFor(fins),
      membrane: {
        tailX: landmarks.peduncleTop.x,
        tailLen: x + width - landmarks.peduncleTop.x,
        topEdge: landmarks.backPeak.y,
        bottomEdge: landmarks.bellyLow.y,
      },
    };
  }, [traits]);

  // Per-fish personality (pure function of seed — see sim/personality.ts):
  // bolder fish roam closer to the glass, all fish cruise at their own
  // pace, and each settles toward its own preferred depth band, so a tank
  // full of fish doesn't read as one particle replayed at different phases.
  const personality = personalityFor(seed);
  const boldInset = 1 - personality.boldness * 0.35;
  // Derived from the fish's OWN baked extent instead of a flat fraction of
  // the canvas: a flat `min(48, w*0.1)` let a large fish's nose sit off-
  // canvas at the wall and gave a tiny fish an oversized, empty-looking
  // margin — neither scales with what's actually being drawn.
  const bakedHalfWidth = baked ? (baked.bounds.width * scale) / 2 : 0;
  // Deliberately NOT scaled by `boldInset` (unlike the vertical insets below):
  // a per-fish personality variance here read as the tank's side walls sitting
  // in a different place for every fish ("why does this one turn around so
  // much earlier?" — requested directly to fix). Every fish now turns at the
  // same physical margin from the true screen edge, sized only by its own
  // baked width so the nose doesn't clip off-canvas.
  const insetX = Math.min(64, Math.max(28, bakedHalfWidth * 0.7));
  const insetTop = Math.min(40, bounds.height * 0.08) * boldInset;
  const insetBottom = Math.min(30, bounds.height * 0.06) * boldInset;
  // The front band sits nearest the glass, over foreground decor — narrowed
  // so those fish don't crowd the tank's edges or sit on top of the
  // foreground pieces the scene puts there.
  const isFront = mode === "tank" && band === "front";
  const box: V2WanderBox =
    mode === "center"
      ? {
          // Wide enough that the "clear" middle (outside `swim.ts`'s
          // `WALL_MARGIN_X`-60px wall-avoidance zone on each side) comfortably
          // exceeds both `ARRIVE_RADIUS` (26px) and the distance a fish covers
          // completing a wall-avoidance turn (~50-90px depending on speed) —
          // at 0.3-0.7 (40% of screen width) that clear zone was only
          // ~30-40px, smaller than a single turn's arc, so the fish's "steer
          // toward box centre" target flipped sign before any turn finished,
          // reading as rapid left-right flipping in place instead of a swim.
          // Height is untouched: `swim.ts` only steers away from the x/z
          // walls — y is a hard position clamp with no yaw effect, so box
          // height was never part of this.
          // A big fish in a small frame needs room for its own length.
          minX: Math.max(bounds.width * 0.12, bakedHalfWidth * 0.8),
          maxX: bounds.width - Math.max(bounds.width * 0.12, bakedHalfWidth * 0.8),
          minY: bounds.height * 0.3,
          maxY: bounds.height * 0.62,
        }
      : (() => {
          const left = roam?.left ?? 0;
          const right = roam?.right ?? bounds.width;
          const top = (roam?.top ?? 0) + insetTop;
          const span = right - left;
          const minX = left + (isFront ? span * 0.2 : insetX);
          const maxX = isFront ? left + span * 0.86 : Math.max(minX + 1, right - insetX);
          const rawMaxY =
            Math.max(insetTop + 1, bounds.height - sandHeightFor(bounds.height) - insetBottom) -
            (hasDepth ? (1 - (depth ?? 0)) * bounds.height * 0.06 : 0) -
            (isFront ? bounds.height * 0.12 : 0);
          const { minY, maxY } = biasedDepthRange(top, rawMaxY, personality.depthBias);
          return {
            minX,
            maxX,
            minY,
            maxY,
          };
        })();

  const swim = useV2Swim({
    box,
    seed,
    // Tank mode was 1.25, then 0.88; pulled back again to 0.6 on direct
    // request ("giảm tốc độ bơi của cá" / reduce fish swim speed) — still
    // comfortably above "stalled" because the shared current below keeps
    // everyone gently moving even mid-glide. Center mode brought down
    // proportionally (0.45 -> 0.32) so the session screen's single focal
    // fish stays calmer too, not just the tank view.
    // NOTE: this is app-level tuning only — `verify-aquarium.ts`'s swim
    // trace exercises the engine at speedFactor 1, so its cruise-speed floor
    // is unaffected by this number.
    speedFactor: (mode === "center" ? 0.7 : 1) * personality.speedFactor,
    // Molly-only: the five creature species in `creature-layer.tsx` pass
    // nothing here and keep their existing independent motion. Measured with
    // individual wander averaged out (400 fish, 60s): this sways the tank's
    // centroid ~66px on the current's own ~42s cycle, against ~10px of
    // residual drift with the current off — i.e. the group visibly moves as
    // one body of water. Peak drift is ~12px/s vs ~32px/s of swimming, so a
    // fish heading upstream still makes headway.
    currentStrength: mode === "tank" ? 1 : 0,
    enabled: !dead,
  });

  const depthScale = hasDepth ? scale * lerp(0.82, 1.08, depth ?? 0) : scale;
  const depthOpacity = hasDepth ? lerp(0.78, 1, depth ?? 0) : 1;
  const bakedWidth = baked ? baked.bounds.width : 1;

  const liveTransform = useDerivedValue<Transforms3d>(() => {
    const yaw = swim.yaw.value;
    const roll = swim.roll.value;
    const pitch = swim.pitch.value;
    const beatPhase = swim.beatPhase.value;
    const bob = Math.sin(beatPhase) * 1.5 * Math.max(0.3, swim.speedNorm.value);
    // Small volume cue as the fish steers through depth (z, not the
    // structural per-fish `depth` prop that already drives depthScale
    // above) — kept weak so a back-band fish coming forward never reads as
    // if it should occlude mid-layer decor.
    const zNorm01 = Math.max(0, Math.min(1, swim.z.value / Z_MAX / 2 + 0.5));
    const renderScale = depthScale * lerp(0.92, 1.08, zNorm01);
    // Pays back the motion the edge-on spine-warp damping (WarpedBody,
    // above) removes: broadside the body bends, edge-on it shimmies
    // horizontally instead, and the two cross-fade with |sin yaw|.
    const wobble = 2.5 * Math.abs(Math.sin(yaw)) * Math.sin(beatPhase);
    // Visible on-screen arc through a turn ("update 2d fish v2" plan, Part
    // C): proportional to `roll` (not integrated into position), so it
    // rises and falls with the turn itself and self-corrects to ~0 once the
    // fish is back on a straight heading — deliberately NOT folded into
    // `swim.y`'s own box-clamped approach, which has no notion of "turning"
    // at all. World-space (added here, before the mirror/matrix below), so
    // it reads the same regardless of which way the fish is facing.
    const arcOffset = roll * ARC_GAIN_PX_PER_RAD;
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    // Art is nose-left: yaw=0 is heading +x (rightward), which must draw
    // mirrored (nose right), so w<0 there — verified against `toMatrix3`'s
    // index mapping in node_modules directly, see the plan doc.
    const w = -(c >= 0 ? 1 : -1) * Math.max(Math.abs(c), EDGE_ON_MIN_WIDTH);
    const q = s / (PERSPECTIVE_RATIO * bakedWidth * renderScale);
    const matrix: Matrix4 = [w, 0, 0, 0, 0, Math.cos(roll), 0, 0, 0, 0, 1, 0, q, 0, 0, 1];
    return [
      { translateX: swim.x.value + wobble },
      { translateY: swim.y.value + bob + arcOffset },
      { rotate: pitch * Math.cos(yaw) },
      { matrix },
      { scaleX: renderScale },
      { scaleY: renderScale },
    ];
  });

  if (!baked) return null;

  if (dead) {
    const rect = Skia.XYWHRect(
      baked.bounds.x,
      baked.bounds.y,
      baked.bounds.width,
      baked.bounds.height,
    );
    const restingHalfHeight = (baked.bounds.height / 2) * scale;
    const deadLeft = roam?.left ?? 0;
    const deadSpan = (roam?.right ?? bounds.width) - deadLeft;
    const deadX = deadLeft + insetX + ((seed * 9973) % 1) * Math.max(1, deadSpan - insetX * 2);
    const deadY = bounds.height - sandHeightFor(bounds.height) * 0.4 - restingHalfHeight;
    const deadTransform: Transforms3d = [
      { translateX: deadX },
      { translateY: deadY },
      { rotate: (seed - 0.5) * 0.24 },
      { scaleX: seed > 0.5 ? scale : -scale },
      { scaleY: -scale },
    ];
    return (
      <Group
        transform={deadTransform}
        layer={
          <Paint opacity={DEAD_OPACITY}>
            <ColorMatrix matrix={DEAD_GRAYSCALE_MATRIX} />
          </Paint>
        }
      >
        <SkiaImage image={baked.image} rect={rect} fit="fill" />
      </Group>
    );
  }

  return (
    <Group transform={liveTransform} opacity={depthOpacity}>
      {transitionFrom && (
        <Group opacity={fadeOut}>
          <WarpedBody
            baked={transitionFrom}
            phaseOffset={phase}
            beatPhase={swim.beatPhase}
            speedNorm={swim.speedNorm}
            effort={swim.effort}
            yaw={swim.yaw}
            roll={swim.roll}
            pivots={pivots}
            membrane={membrane}
          />
        </Group>
      )}
      <Group opacity={fadeIn}>
        <WarpedBody
          baked={baked}
          phaseOffset={phase}
          beatPhase={swim.beatPhase}
          speedNorm={swim.speedNorm}
          effort={swim.effort}
          yaw={swim.yaw}
          roll={swim.roll}
          pivots={pivots}
          membrane={membrane}
        />
      </Group>
    </Group>
  );
});
