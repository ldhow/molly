# The 2D renderer — how it works

The tank's 2D renderer, living entirely under
[`src/shared/aquarium/`](../shared/aquarium/) — official as of the legacy
renderer's removal, selectable via the render-mode toggle on the Tank screen
(labelled **2D**) alongside the 3D renderer. Read this before changing
anything under `src/shared/aquarium/` — it's the equivalent of
`fish-art-guide.md` / `tank-3d-guide.md` for this tree.

## Why this renderer looks the way it does

The legacy renderer this replaced drew a fish as three separately-baked
layers (body, tail, pectoral) with a rigid tail rotation and a body ripple
that shears cross-sections sideways instead of bending them. This renderer
instead bakes body + fins (each its own translucent shape, `fish/fins.ts`)
into ONE texture and animates the whole thing with a rigid spine bend, so the
whole animal moves as one piece even though the silhouette isn't a single
outline anymore — the "one organism bends together" property comes from the
shared warp on one baked texture, not from the outline itself being one path.

The whole thing lives in one directory, deliberately self-contained:

```
src/shared/aquarium/
  core/       IR, the one Skia emitter, the bake cache, SkSL shaders
  fish/       anatomy (original silhouette), fins, pigment/patterns, spine warp math
  scene/      planted-aquarium generators, composition, themes
  sim/        steering (x,z,y swim model) + per-fish personality
  render/     React/Skia components — the only public surface
```

It imports **only**: `@/shared/fish/{types,catalog}` (trait/colour data,
read-only) and generic shared libs (`@/shared/lib/*`,
`@/shared/constants/tank.ts`). Not `@/shared/fish/render-spec.ts` — that
module still exists but is now 3D-only (its skin-texture bake), so this tree
keeps its own `render/dead-fish.ts` copy of the dead-fish constants instead
of reaching into it. Not `@/shared/hooks/use-fish-swim.ts` either — that hook
was the legacy renderer's steering and is now 3D-only; this tree owns its own
(`sim/swim.ts`), see **Behaviour** below. See
[`aquarium/README.md`](../shared/aquarium/README.md) for the full import
allowlist.

## How a fish is built

Five stages, each a separate module:

1. **Anatomy** (`fish/body-profile.ts` for the body curve tables,
   `fish/profile.ts` for the PCHIP math, `fish/fins.ts` for fins,
   `fish/anatomy.ts` gluing them together) — a BODY-ONLY closed outline (a
   monotone-cubic/PCHIP half-height curve, top and bottom independently)
   from **hand-authored control points in `body-profile.ts`** — an original
   silhouette, not derived from the legacy 2D renderer's shape (an earlier
   version fit the curve to the legacy renderer's exact body path via a
   now-deleted `legacy-fit.ts`; see **Art direction** below for why and how
   that changed) — plus **separate translucent fin shapes** from one
   generic fan builder in `fins.ts` (`FinSpec` → hub + margin + rays,
   per-trait tables for dorsal/anal/pelvic ×2/pectoral ×2/caudal). An
   earlier version of this fused fins into the body outline as raised-cosine
   "bumps" — that reads as a lumpy potato with no fin/body separation and no
   real peduncle; fins as their own shapes, drawn root-opaque-to-tip-
   translucent and buried under the body's own skin fill (the "buried root"
   draw order — see `bake-fish.ts`), is what actually reads as a fish.
   Extending anatomy (a new tail, a new dorsal) means one entry in
   `body-profile.ts`'s tables (body) or `fins.ts`'s `FinSpec` tables (fins).

2. **Pigment** (`fish/pigment.ts` for the generators, `fish/pattern-defs.ts`
   for this renderer's own pattern vocabulary) — palette gradient, pattern
   generators, shimmer, scales, rarity material. Every generator places
   shapes purely in terms of `PigmentGeom`'s landmarks and body curves
   (`topAt`/`bottomAt`) — never a literal legacy-frame coordinate — so a
   body re-sculpt doesn't strand any of them; this was tightened during the
   original-silhouette rework, since four of the "already relative"
   generators (`stripes`, `patches`, `speckle`, `shimmerPrimitive`) turned
   out to still carry hardcoded absolute numbers left over from the legacy
   frame. The clip is the same body-only outline `outlineD` — patterns land
   on the trunk and stop at the fin roots.

3. **Spec + bake** (`fish/bake-fish.ts`) — composes body + fins + pigment into
   one IR tree and bakes it to a single texture (`core/bake.ts`) — one layer,
   not the old pipeline's three, since the tail no longer animates as a
   separate piece. Draw order is the "buried root" trick: far pectoral → far
   pelvic → caudal → dorsal → anal + near pelvic → the OPAQUE body skin group
   (which buries every fin root's seam) → gill/contour/rim/shimmer → near
   pectoral → face. `fin/hub` placement is verified strictly inside the body
   by each fin's `sink` value and every fin's median tip strictly outside it
   — see `scripts/verify-aquarium.ts`'s anatomy invariants. Face features
   (eye, mouth, gill cover) anchor to `u`-fractions of the head
   (`xAt(u)`, `topAt(u)`/`botAt(u)`) rather than absolute pixel offsets from
   the nose plane, so a future snout re-sculpt moves them automatically
   instead of needing another by-eye re-tune; the gill patch additionally
   scales with `landmarks.halfHeight` so it doesn't look undersized on a
   deeper head (balloon).

### Art direction

The body is a genuinely original design, not the legacy renderer's "chunky
realistic molly" resized — a plump, storybook-cozy companion fish.

**Surface treatment is a detailed illustration: a drawn fish, lit like a real
one.** It replaced a flatter "bold mascot" pass (2.1px keyline, one compact
highlight, white-ringed eyes), which held up at thumbnail size but looked like
clip art on the session screen.

- **Light follows the body.** Every shading layer in `bake-fish.ts` is a
  `contour(u0, u1, v0, v1)` band running along the back or belly: shoulder
  sheen, wet highlight, belly shadow, bounced water light. Gradients placed in
  screen space sit on the fish like stickers.
- **Shadows go cool, light goes warm** (`fish/tone.ts`). Mixing toward pure
  black or white greys the colour out. For the same reason no palette should be
  pure `#000`: there is nothing left to shade.
- **Two inks.** Body and tail are outlined separately (`bodyStrokeD` /
  `caudalStrokeD`), each in a dark version of its own colour, at ~1px.
- **Fins are hinged along a base line** (`uEnd`), with many fine rays that curve
  and fork, resampled from a short control table. The control table shapes the
  margin; `rayCount` sets how many rays are drawn.
- **The tail has no seam.** The skin ends in a rounded cap over the fin root and
  bleeds along the rays; nothing strokes that edge.
- **Scales** run nose to tail in body-relative rows, each a crescent with its
  free edge toward the tail, and stop at the gill cover: a fish's face is bare.
  They are merged into one path per opacity level.
- **Eyes** (`fish/eyes.ts`) are a metallic iris filling the whole eye, with no
  white. Five styles, one per individual. Near-black fish get a gold iris.
  Radius is an authored constant, never derived from `halfHeight`.

**Ink markings** (`fish/ink.ts`) draw zebra, caramel zebra, tiger and sanke, and
were designed from photos of the real fish. Pigment fills whole scales, so a
marking has a ragged edge, never an outline; on fins it streaks along the rays.
Each mark is a strength field over `(u, v)` plus noise. Sanke is a white fish
with a red cap and a few blots. It has **no bars**; those are the zebra's.

Palettes stay authentic to each variety: Gold Dust really does have a black
head and dark fins, Sanke its red cap. Don't recolour the catalog toward one reference image — the style is
shared, the colours are each variety's identity.

Measurement convention:
`aspect = length(nose→peduncle) / max(top(u)+bottom(u))` — legacy standard
measures 2.48:1 under this convention; this renderer's `standard` targets
~1.97:1 (stubbier, rounder) and `balloon` ~1.29:1 (short, egg-round), both
checked by `verify-aquarium.ts`'s body-proportion assertions. The back
crests forward of centre (a "shoulders up" read), the belly peaks just past
centre, and the peduncle sits genuinely **on-axis** (legacy's rides high,
`peduncleMidY ≈ -4.85`; here `≈ -0.7`) — a real proportional break from the
old design, not just a resize. Fins dial `bulge` up / `scallop` down from a
realistic fish's proportions for rounder, less spiky-comb margins.

**The spine-warp injectivity budget is the hard constraint that shapes every
number here** (`spine.ts`'s fold-safety ceiling, `verify-aquarium.ts`'s
`INJECTIVITY_BUDGET_MAX = 0.65`): it scales roughly with `nMax / bakeBoundsWidth²`,
so a shorter, deeper body — exactly what "stubbier" means — pushes it hard.
A naive 1:1 balloon computes to ~0.78, an outright failure. The levers, in
order: a fuller/longer caudal fan (protects bake-bounds width, and is the
right storybook look on a stubby body besides), `SPINE_PAD` (raised 18→22
for the deeper balloon body), and only as a last resort a per-body
`FIN_SCALE_BY_BODY` multiplier in `anatomy.ts` — never the budget ceiling
itself. Re-measure via `verify-aquarium.ts` before changing proportions
again; don't guess.

4. **Swim bend** (`fish/spine.ts` + `core/sksl/warp.ts`) — a rigid
   normal-offset warp of the whole baked texture: `d(x) = A(u)·sin(phase −
K·u)` with a tail-weighted amplitude envelope, offsetting each point along
   the curve's NORMAL (not straight down), so cross-sections stay rigid and
   the silhouette bends with the fill. `spine.ts` is the reference
   implementation (pure TS, forward + inverse); `core/sksl/warp.ts`
   re-derives the identical formula in SkSL. They're written out twice on
   purpose — a shared template can compile and still be wrong in a way
   neither language's typechecker catches — and
   `scripts/verify-aquarium.ts` renders a sampled grid through both and
   asserts sub-pixel agreement.

   `render/fish-layer.tsx` draws this as `<Rect><Shader
source={warpEffect}><ImageShader .../></Shader></Rect>`, degrading to a
   plain rigid `<Image>` if the shader fails to compile (shouldn't happen,
   but mirrors `fish-picture.ts`'s `FISH_RENDER_MODE` degradation contract).
   Dead fish never animate — they always use the rigid path.

   On top of the bend, `membraneOffset` (same file, same SkSL twin) ripples the
   fins late behind the stroke and shortens the tail as it sweeps toward or away
   from the viewer, and the shader adds a sheen that travels down the flank. How
   hard all of this works follows `effort` from `sim/swim.ts`, which is high
   while accelerating and near zero in a glide. Pectorals do the reverse: they
   scull most when the fish hovers.

   Edge-on (see **Behaviour** — the fish turns through depth, not by
   flipping), the warp's local-y displacement would read as a thin sliver
   waving up/down instead of a tail sweeping side to side: `fish-layer.tsx`
   damps `ampScale` by `lerp(0.35, 1, |cos yaw|)` there and pays the lost
   motion back as a whole-sprite horizontal wobble, so a broadside fish body-
   bends and an edge-on one shimmies instead — the two cross-fade with
   `|sin yaw|`.

## Creatures — the other 5 species

This tree is also the ONLY renderer that draws non-molly species (otter,
turtle, shrimp, axolotl, snail) — 3D only ever sees the molly individuals in a
tank (`tank-view.tsx` filters the rest out before handing `MollyTankFish[]`
to it). See `@/shared/lib/tank-fish.ts`'s header for the
`MollyTankFish`/`CreatureTankFish` discriminated-union trick that makes that
filter free (a `MollyTankFish[]` is structurally assignable wherever
`AnyTankFish[]` is expected).

**Module pattern**, one directory per species under `creatures/<species>/`:

```
creatures/<species>/
  anatomy.ts        // silhouette + landmark points, whatever shape fits this body plan
  limbs.ts           // legs/gills as their own geometry, when the species has any
  pigment.ts          // this species' own small variant -> palette mapping
  bake-creature.ts    // composes anatomy + pigment, draw order, bakes to one texture
```

`creatures/bake-creature.ts` (no species subfolder) is the ONE dispatcher —
`render/creature-cache.ts` calls only `bakeCreature(Skia, speciesId, variant,
dpr)`/`creatureBakeKey(...)`, never a per-species module directly, so
shipping a species' real anatomy is a one-line `case` added to that
dispatcher's `switch`, nothing else. A species with no `case` yet falls
through to `creatures/bake-placeholder.ts` — a simple proportioned blob at
the right palette/size, not a crash — which is how all 5 species shipped
end-to-end (economy, picker, Fishdex, stats, cross-renderer fallback) before
any of them had real anatomy.

**Lighting IS shared, even though anatomy isn't.** Every species'
`*SkinPaint()` builds the same `{top, mid, bottom, outline}` shape, and all
five now build it from `core/shading.ts`'s `warmLight`/`coolShadow` rather
than `lighten`/`darken` — same `t` values, hue-aware output. Their single
`blend: "screen"` gloss lobe uses `SPECULAR_TINT` for the same reason the
fish's does. Two things to NOT "fix":

- These ramps are **top-lit, not counter-shaded**, and that is correct: fur
  and a shell are lit from above, and only a fish has a genuinely
  counter-shaded belly. The otter's pale belly is a separate radial patch in
  its `bake-creature.ts`, which is the right way to express it.
- The **snail's foot ramp is inverted** (`top: coolShadow`,
  `bottom: warmLight`) relative to every other one in the tree. A sole is lit
  by bounce off the substrate below it. Leave it inverted.

**Anatomy is NOT the fish model reused.** `fish/pigment.ts`'s `PigmentGeom`
contract (`topAt`/`bottomAt`, a single-valued top/bottom half-height curve)
is fish-shaped on purpose and stays fish-only — a snail's coiled shell or a
turtle's domed carapace aren't expressible as one. What's actually generic
lives in `core/pigment-toolkit.ts` (rng seeding, `blobPath` for small
decorative blobs — patches, scutes, spots — and `ribbonAlongPath`, a ribbon
traced along an arbitrary parametric centerline) and `core/limb-chain.ts`
(`circleChain` — a tapered chain of overlapping circles for jointed or
stalk-like limbs: shrimp's thin legs, axolotl's gill fronds and stub legs,
otter's short legs). Two lessons worth knowing before adding a sixth
species:

- `blobPath` is for SMALL decorative shapes, not a whole-body silhouette —
  its 7-point construction has a real seam/corner at its start angle,
  invisible on a tiny patch but a visible flaw on a large body outline (this
  cost a debugging pass on an early round-body attempt before landing on a
  plain two-arc ellipse instead). A whole body/shell outline wants `pchip`
  (elongated, fish-style — snail's shell, axolotl's and otter's bodies) or a
  plain ellipse (round bodies — turtle's shell, otter's head), not
  `blobPath`.
- `circleChain` (a chain of overlapping filled circles) beats a hand-rolled
  tangent-line capsule outline for any tapered limb — two overlapping
  circles can't self-intersect or produce a stray spike the way bitangent
  math can get subtly wrong at certain radius/length ratios (this also cost
  a debugging pass on an early hand-rolled leg outline).

**Locomotion.** Three kinds, and they are not three settings on one engine —
`crawl` is a different engine (see the next section). The swimming two:
every species is `rigid` (swim-transformed but not body-bent) except
axolotl, the one `undulating` species — it's the only
non-molly body that spine-warps, sharing `fish/spine.ts`'s tuned amplitude/
wavenumber constants and `core/sksl/warp.ts`'s shader (both operate on a
baked texture's bounds generically; nothing about the warp itself is
fish-shaped). `render/creature-layer.tsx` is `fish-layer.tsx`'s non-molly
counterpart: same swim engine and perspective-matrix transform (a
DELIBERATE, documented duplication rather than a shared import, so this file
can never regress the fish renderer's own verified tuning), but branches on
`getSpeciesDef(speciesId).locomotion` to pick the plain `<Image>` path or the
same `WarpedBody`-style shader path `fish-layer.tsx` uses. It is a
dispatcher over three sibling COMPONENTS (`SwimmingCreature`,
`CrawlingCreature`, `DeadCreature`) rather than three branches in one, since
each owns a different set of hooks; `speciesId` and `status` are fixed for
the life of a `key`, so no mount ever flips between them mid-animation.

### The snail doesn't swim — `sim/crawl.ts`

A snail is not a slow fish. It has no swim bladder and no fins; it glides on
its foot, and the only places it can be are the substrate, the glass, and
whatever is rooted in the tank. Steering it with `sim/swim.ts`'s free
(x, z, y) particle produced a snail hovering in open water — the one thing a
snail never does — and no amount of "steer it back down" tuning fixes a model
that can represent the wrong state in the first place.

So `locomotion: "crawl"` runs a different model: a **track** (an open
polyline of surfaces) plus a 1-D position along it. The snail cannot leave
the track — not "is pulled back from open water", but has no degree of
freedom pointing there — which is why `verify-aquarium.ts`'s crawl trace can
assert its contact point is on the track to within 0 px over 12 seeds x 90 s.
The shrimp (`creatures/shrimp/`) is bound by the exact same engine —
everything below is written against the snail as the concrete example, but
`sim/crawl.ts` itself has no species-specific code in it.

**The shrimp can dash; the snail cannot.** A shrimp really does dart in a
straight line through open water, then settle back onto a surface — so
`stepCrawl` takes an opt-in `canDash` flag (default false, so the snail and
the generic engine trace are untouched) that adds a third mode alongside
`glide`/`graze`. A dash picks a target that is **already on the track**,
freezes `s`, and interpolates `x`/`y` straight there through open water at
`DASH_SPEED`, snapping `s` to the landing point when it completes — so the
"cannot leave the track" invariant still holds at every moment the shrimp is
_crawling_, and the exception is a bounded, always-terminating excursion
between two legal positions rather than a second free-swimming degree of
freedom. `render/creature-layer.tsx` needs no special case (its transform
only ever reads `crawl.x/y/angle`), and the per-species opt-in lives in that
file's `DASH_CAPABLE` map next to `SWAY_RIG`. `verify-aquarium.ts` asserts
dashes happen, always finish, stay in the tank box, and stay occasional
(~2% of the time) rather than becoming the shrimp's main gait.

**Crawlers are free of `TANK_CAPACITY`.** `shared/lib/tank-membership.ts`'s
`occupiesTankSlot()` returns false for any `locomotion: "crawl"` species, so
snails and shrimp always auto-join the tank and never push a fish into the
Holding Tank. The rule is keyed on locomotion, not an id list, so a future
crawler is free by construction and can never disagree with which renderer
it actually uses. The cap still bounds the free-swimming population, which is
what it was always really for.

Three pieces, mirroring the swim engine's split:

- `sim/crawl.ts` — pure, worklet-safe. `buildCrawlTrack()` lays out the
  route (down the left glass -> chamfered corner -> substrate -> up and over
  ONE seeded decor stem -> substrate -> corner -> up the right glass);
  `stepCrawl()` advances arc length with a pedal-wave surge, alternates
  `glide`/`graze` spells, and bounces at the track's ends.
- `sim/use-crawl.ts` — the `use-v2-swim.ts` twin: one `useFrameCallback`,
  results out as SharedValues.
- `render/creature-layer.tsx`'s `CrawlingCreature` — places the art.

**The track's normal convention is load-bearing.** Walking the polyline in
increasing `s`, the tank's interior is always to the LEFT of the direction of
travel. That single rule is why placement is `translate(contact)` +
`rotate(tangent)` with no per-surface special case: the substrate, both panes
of glass, and both faces of a stem all fall out of it, and a snail crossing
over a stem's top correctly ends up on the far face. Reversing direction
flips the SPRITE (`dir`), never the normal — the snail is still stuck to the
same side of the same surface.

The art has to hold up its end of that contract, so `creatures/snail/
anatomy.ts` is authored in a frame where **the sole's contact line is y = 0,
+x is forward, and -y is away from the surface**. `verify-aquarium.ts`
asserts both halves (nothing below the sole line; the head forward of the
shell), because an art change that quietly moved the body off y = 0 would
show up as a snail sunk into the sand or floating off the glass, in the app
only.

**Climbable decor** is passed in, not discovered: `aquarium-canvas.tsx`
derives `ClimbProp[]` from the composed scene and hands each snail only the
pieces in **its own depth band**, because a snail is drawn inside that band's
`ParallaxGroup` — stems from another band would be offset by the parallax
delta and the snail would climb empty water beside the plant. Pieces shorter
than `CLIMBABLE_MIN_HEIGHT` (pebbles, carpet plants) are filtered out, and
the climb stops at 78% of a piece's height, since the top of a plant is
foliage rather than a perch.

**Two textures, not one.** The two `crawl` species — snail and shrimp — are
the only ones that bake in pieces (`part: "body" | "tentacles" | "antennae" |
"full"`, threaded through `creatureBakeKey`/`bakeCreature`/
`getCachedCreature` as an optional argument every other species ignores). A
rigid texture sliding along a wall reads as a sticker, and a crawler has no
body-bend to carry motion of its own — so the snail's eye stalks and the
shrimp's antennae each bake separately and rotate about their own pivot
(`TENTACLE_PIVOT`, `ANTENNA_PIVOT`), which sits inside the head/carapace so
the roots stay buried under the body fill at every sway angle (the same
"buried root" rule fin roots use). `render/creature-layer.tsx`'s
`CrawlingCreature` doesn't hardcode either species — a small `SWAY_RIG` map
keyed by `speciesId` supplies the part name and pivot, so a third `crawl`
species would need one entry there and nothing else changed in that
component. `part: "full"` is the whole creature in one texture, the swaying
appendage at rest — what every static surface (Creaturedex, Holding Tank,
the dead creature) draws, since those have no animation to justify a second
draw call.

**A dead crawler rests differently.** The generic dead treatment centres a
capsized creature's bounds on the sand; a crawler's art hangs entirely above
its own origin, so `DeadCreature` offsets by a full art height instead —
which lands the shell on the substrate with the foot up, exactly how a dead
snail is found.

**Shell geometry, one trap worth knowing.** A ribbon traced along 2+ turns of
a log spiral OVERLAPS ITSELF, and Skia fills by winding number: the overlaps
cancel and the shell renders as a translucent target you can see the body
through. The union of the tube is just its outermost whorl anyway, so
`buildShellD()` traces only the last turn's outer edge, closes it with a
rounded aperture lip, and lets `pigment.ts` draw the inner whorls as MARKS on
that fill (a seam line, and per-turn bands emitted innermost-first so each
whorl paints over the one it grew from). Bands run ALONG the coil, not
across it — a band drawn across the tube lands at the same polar angle on
every turn and the coil reads as a pie chart.

**Preview.** `render/creature-preview.tsx` bakes a `{speciesId, variant}`
through this same pipeline and renders it as a static, non-swimming
`<Image>` — every non-molly preview surface (the home-screen species picker,
the Fishdex, the Holding Tank tile) routes through it, since those species
have no legacy-renderer vector art to fall back to the way molly's `FishBody`
preview does.

**Verification.** `verify-aquarium.ts`'s "Creature bakes" section and
`aquarium-preview.ts`'s "Creatures" gallery section both iterate
`SPECIES_LIST` through the same `bakeCreature` dispatcher every render path
uses. The snail adds two of its own: verify's "Snail crawl" section (art
frame contract + a 12-seed x 90 s crawl trace) and the preview's "Snail — the
crawl track it is bound to" strip, which draws the same texture at 14 points
along a real track. Whether the foot actually meets the substrate, the glass
and both faces of a stem is only judgeable by looking, and that strip is
where you look — a species graduating from placeholder to real anatomy is covered by
both automatically, no script change needed.

## How the tank is composed

`scene/` is a small procedural-decor system, not a fixed set of decorations:

- `scene/gen/*.ts` — pure, seeded generators (`driftwood`, `anubias`,
  `vallisneria`, `stemBush`, `seiryuStone`, `substrateMound`, `pebbles`,
  `kelp`, `bloom`, `cabomba`, `sword`), each returning IR nodes + a bounding box + (for driftwood) mount
  **anchors** other pieces can attach to. `core/ir.ts`'s `GroupTransform`
  (translate/rotate/scale on a group) is what lets a leaf be authored
  pointing straight up and then placed at any angle — don't hand-rotate path
  coordinates, that's exactly the class of bug this exists to prevent.
  Driftwood also takes a `mirror` flag (`GeneratorArgs.mirror`): it flips the
  horizontal sign at every step of the trunk/branch random walk (same rng
  sequence, same organic wander, reflected), not the heading algebra — an
  earlier version's `trunkHeading` could only ever produce a rightward lean
  regardless of which side of the tank a piece sat on, so a "second,
  mirrored driftwood on the right" was structurally impossible until this
  existed.
- `scene/themes/nature-scape.ts` — the authored composition: WHERE each piece
  sits (`xFraction`), which layer it's in, and what it attaches to. Tuned by
  eye against real aquascaping composition rules (concave "U" layout, a
  focal point on a rule-of-thirds line, deliberate left/right asymmetry, and
  distinct fore/mid/background zones), not generated — the point of a theme
  is a human decided the composition, per `nature-scape.ts`'s own header
  comment.
- `scene/compose.ts` — resolves attachments, converts `xFraction` to actual
  pixels, and applies a size factor (`sizeFactorFor`) so the same theme
  doesn't flood a narrow portrait canvas with fixed-pixel-size decor. The
  factor is the min of a canvas-WIDTH-relative term and a canvas-HEIGHT-
  relative one, not width alone: on a short landscape canvas the water
  column height is the actual binding constraint (a driftwood trunk scaled
  for a tall portrait column has branches that reach much further
  horizontally from the same lean angle), and this measurably intruded into
  the swim lane at 844×390 before the height term was added. Real
  regressions here are caught by `verify-aquarium.ts`'s column-occupancy
  check (see below), not eyeballing.
- `render/scene-layers.tsx` + `render/decor-cache.ts` — bakes each piece once
  (same `core/bake.ts` LRU as fish) and draws it with a per-piece sway
  transform. Depth is carried by COLOUR, not opacity: `scene/depth.ts`'s
  `decorTintMatrix` pulls `far`/`back` pieces toward the water colour while
  they stay opaque. Fading them instead lets every outline behind a boulder
  show through it. The decor cache budget must hold a whole scene at once
  (see `decor-cache.ts`).

**Drawing style.** `gen/style.ts` is the shared vocabulary every generator
uses, matched to the fish: a keyline closes every form, shading is hard-edged
flat tones (a lit side and a shaded side) rather than gradients, shadows go
cool and lights go warm (`shade`/`glow`). `gen/leaf.ts` draws the one broad
leaf that anubias, sword, stemBush and rotala all share. A new species should
start from these two files.

`compose.ts`'s `LAYER_DROP` stands nearer bands lower on the sand, and
`substrateMound` lives in `far` because dead fish are drawn between `far` and
`back` and must not be hidden by it.

Fish interleave with scenery in three depth bands (back/mid/front), so fish
genuinely draw behind mid-ground plants and in front of background ones —
see `aquarium-canvas.tsx`'s draw order and `bandOf()`.

`kelp` and `bloom` are the two newest generators and exist for composition,
not botany: **kelp** is a tall, broad, wavy wall framing both tank
edges (back layer, so it can never crowd the swim corridor), and **bloom** is
a deliberately tiny pink/violet flower cluster that keeps an all-teal scene
from reading monochrome. Two sizing traps worth knowing, both hit during that
build: `compose.ts`'s `sizeFactorFor` clamps to **0.6** on a 390px-wide phone
(its reference width is 700), so decor authored to "reach the top of frame"
must be sized against the _post-clamp_ value or it lands at ~40% height; and
a kelp frond narrower than ~20px post-scale is indistinguishable from the
`vallisneria` grass in front of it, which defeats having a second species.

Note the spaciousness/corridor invariants in `verify-aquarium.ts` rasterize
**mid+front only** — back-layer decor like kelp is deliberately out of their
scope, since it draws behind the fish and cannot block them. Adding mass
there is safe; adding it to mid/front is what those checks police.

**Every background number lives in one place**, `scene/scene-design.ts` —
each species' shape/size/colour ranges (`DriftwoodDesign`, `KelpDesign`, ...),
plus water/substrate gradient stops, bubble count/size, and the back/mid/front
opacity + current-lean constants `scene-layers.tsx` reads. Before this existed
these were literals buried inside each `gen/*.ts` function body and a handful
of `render/*.tsx` consts, uneditable without changing code; every generator
and render file now imports its slice of `DEFAULT_SCENE_DESIGN` at module
scope, the same pattern `fish/body-profile.ts`/`fins.ts` already use.

`yarn aquarium:design`'s **Scene tab** (alongside the existing Shape and
Motion tabs — see `scripts/aquarium-design-editor.ts`'s header comment) is
the live editor for all of it: a slider/colour-picker panel per species plus
Water/Substrate/Bubbles/Layers sections, a real server-rendered preview (the
same `composeScene`/`bakeNodes` path `aquarium-preview.ts`'s full-scene
composite uses, so what you see is pixel-identical to what ships), and drag-
to-reposition on the preview itself for `nature-scape.ts`'s placements. Two
save models, matching the split the tool's header comment documents for
Shape vs Motion: species/water/substrate/bubbles/layers write `scene-
design.ts` directly (a pure config literal — safe to rewrite wholesale);
placements save only `xFraction`/`scale`/`mirror` in place inside `nature-
scape.ts` (`scripts/lib/placement-patch.ts`), since that file carries real
curatorial prose _between_ placement entries (the concave-U layout, rule-of-
thirds rationale) that a whole-array rewrite would destroy — adding/removing
a placement or changing its species/layer/attachment is Copy-code only, same
split the Shape tab uses for `body-profile.ts`/`fins.ts`. Run
`yarn verify:aquarium` after any Scene-tab save.

### Far layer, carpet, rotala

Two more species exist for composition, not botany, same spirit as kelp/bloom:
**carpet** (`gen/carpet.ts`) is a low ground-cover clump scatter kept under
`CarpetDesign.heightMax` on purpose so it never competes with the taller
front/mid pieces for the corridor/spaciousness invariants, and **rotala**
(`gen/plants.ts::generateRotala`) is a red-stem accent sharing `stemBush`'s
body via an extracted `generateStemPlant` helper, just a warmer palette and
its own rng stream. `SceneLayer` also gained a fourth value, `"far"` — dim
(`layers.opacityFar`), distant silhouette decor drawn behind `"back"`, no
fish band ever occupies it (`aquarium-canvas.tsx`'s `bandOf()` still only
returns back/mid/front), and exempt from the composition invariants exactly
like `"back"` (`verify-aquarium.ts`'s `midFront` filter is now an allowlist
of `"mid"`/`"front"`, not a `!== "back"` exclusion).

### Base scene and the user's decor

`themes/nature-scape.ts` exports two themes. `NATURE_SCAPE` is the full authored
scene. `BASE_SCAPE` is its far and back layers plus ground cover: what everyone's
tank starts with, for free. The middle is left open on purpose, because that is
where decor bought in the shop goes. `AquariumCanvas` draws the user's placed
items (`userScape`) over `BASE_SCAPE`.

Shop items (`@/shared/decor/catalog.ts`) name a `species`, `seed` and `scale` and
are drawn by the same generators as the scene, so bought decor always matches it.
Ornaments (moss ball, amphora, treasure chest) live in `gen/ornaments.ts`. A
piece can cap its height with `maxHeightFraction`, for canvases much shorter than
they are wide.

There used to be a PNG sprite mode and a Blender-rendered mode as well, with a
toggle between them. Both were removed when the inked style became the only one.
The source PNGs are still in `assets/images/scene/`, but nothing bundles them.

### Bake budget — the invisible failure mode

`render/decor-cache.ts` bakes **synchronously inside render** and evicts by
LRU, so a theme whose distinct `bakeKey`s don't all fit in
`DECOR_BUDGET_BYTES` re-bakes evicted pieces every frame. That reads as a
permanently low frame rate with nothing visibly wrong to bisect from, which is
why `verify-aquarium.ts` §8 now checks it: the working set summed per bakeKey
against a 25% margin (margin, not a bare fit — the LRU is a module singleton,
so a rotation transiently holds both canvas sizes' key sets), no single bake
over 2MB.

Bake resolution is per depth band (see `DECOR_DPR_BY_LAYER` in
`core/decor-budget.ts`). Bytes go as DPR squared, and the two back bands hold nearly all of a theme's
pixels while being the bands nobody can inspect: hazed, behind every fish,
drifting under parallax. Baking them at foreground fidelity spent
~2x the bytes on the half of the scene that is deliberately out of focus, and
that waste was exactly the budget a densely-planted background needs. Safe to
key off the layer because `bakeKey` includes it, so a piece can never be
looked up at a DPR it wasn't baked at.

`render/scene-layers.tsx` also splits `StaticDecorPiece` from
`SwayingDecorPiece`: hardscape and ground cover have `swayHeight === 0` and a
constant transform, so they don't need the per-frame `useDerivedValue` worklet
that reads the clock. The branch is stable per key (`swayHeight` is a property
of the generated art, not of render state), so it can't swap a hook-using
component for a hookless one under the same key.

### Parallax

`render/parallax.tsx`'s `useCameraX()` is a slow autonomous horizontal drift
(a sine wave, `layers.parallaxAmplitude`/`parallaxPeriodSec`) — the closest
thing this renderer has to a camera. `ParallaxGroup` applies a per-band
fraction of it (`layers.parallaxFar/Back/Mid/Front`) so far decor drifts
least and front decor most, which is what actually sells depth once a fourth
band existed to show it against. Each fish band is wrapped in the SAME
`ParallaxGroup` as its matching decor layer (in `aquarium-canvas.tsx`) so
fish never slide against the scenery they weave between. `AquariumSubstrate`
overscans by a fixed margin (`OVERSCAN` in `water.tsx`) comfortably past the
max drift so panning never reveals canvas past the sand. Static tooling
(verify/preview/editor) never renders through this component, so it composes
at rest (camera = 0) — parallax needs no accounting there.

### Substrate texture

`AquariumSubstrate` moved from a flat gradient rect to `core/sksl/substrate.ts`'s
shader — the same gradient plus static per-pixel grain and a sparse darker
speckle scatter (`substrate.grainStrength`/`speckleDensity`/`speckleColor`),
no time uniform since sand doesn't move. `aquarium-preview.ts`'s sand pass
uses the identical effect so the preview stays pixel-matched to the app.

## Behaviour

Two engines, not one. Everything that swims runs `sim/swim.ts` (below);
`locomotion: "crawl"` species run `sim/crawl.ts` instead — see "The snail
doesn't swim" above, and note the two share nothing but `wrapToPi`.

**`hover` is short on purpose, and the reason is a trap worth knowing.**
Its duration (1.2-2.6s) and speed (0.28x) look timid next to the other modes
because they were retuned after hover started actually running. Hover's
target is a jitter within `HOVER_JITTER` (20px) of the fish, and arrival
used to be `hypot(dx, dz) < ARRIVE_RADIUS` (26) — so hover retargeted out of
itself within a frame or two and measured **0.3% of elapsed time** in the
shipped build. Excluding hover from arrival fixed that bug and let its
original, never-exercised 3-6s duration at 0.12x speed run for the first
time: **18% of all time**, with stalls up to 9.4s, i.e. "the fish keeps
stopping for no reason". None of the existing swim checks caught it — they
measure mean speed and turn behaviour, and a fish that is motionless an
eighth of the time still has a fine mean. `verify-aquarium.ts`'s swim trace
now asserts stalled-time and longest-stall directly (`STALL_VX`). Re-run it
rather than eyeballing if you touch a mode's duration, speed or transition
weights.

This renderer owns its own steering (`sim/swim.ts` + `sim/use-v2-swim.ts`) —
it does NOT bias the shared `@/shared/hooks/use-fish-swim.ts` /
`@/shared/lib/swim-model.ts` engine 3D uses (an earlier version of this doc
described it that way; that stopped being true once "don't flip, turn around
by moving" needed a real heading, not a binary `facingRight`). `sim/swim.ts`
only _imports_ `wrapToPi`/`MAX_DT` from the shared model — both pure,
side-effect-free — everything else is its own.

**Why a real heading, not a flip.** The old model steers `(x, y)` and signals
facing with a boolean; `use-fish-swim.ts` renders a direction change as
either a mirror or a timed 420ms `rotateY` sweep — visually, the fish flips
over. `sim/swim.ts` instead steers a particle through `(x, z, y)` — `x`
screen-horizontal, `z` depth (toward/away from the glass, boxed at ±`Z_MAX`,
a STEERING variable only, never fed into which scenery band a fish draws
in), `y` a separately-damped vertical approach — and `yaw = atan2(dz, dx)` is
a continuous heading. A U-turn is a turn-rate-limited arc through yaw values
near ±π/2 (edge-on to the viewer), the same way an actual fish turns in
three dimensions, not a discrete state flip.

`render/fish-layer.tsx` turns `yaw` into a screen transform via a hand-built
six-entry `Transforms3d` stack — `translateX/Y`, `rotate` (pitch, killed at
edge-on by `Math.cos(yaw)`), a `{matrix: Matrix4}` entry doing the mirror +
perspective (`w = -sign(cos yaw)·max(|cos yaw|, EDGE_ON_MIN_WIDTH)`,
`q = sin(yaw) / (PERSPECTIVE_RATIO · onScreenWidth)`), then `scaleX/scaleY`
— not a plain `rotateY`, which would either plateau visibly at a clamped yaw
or make the sprite blink to near-zero width for ~11 frames at true edge-on.
`EDGE_ON_MIN_WIDTH` is a width FLOOR baked into the matrix, not a yaw clamp,
so the fin silhouette (full dorsal, full caudal fan, the eye) stays readable
through the thinnest part of a turn. `roll` is a genuine longitudinal bank
into the turn (collapses to `Math.cos(roll)`'s vertical squash under the
matrix), not the old model's `bank`, which was actually a pitch.

A cozy-tank "broadside bias" (`BROADSIDE_BIAS` in `sim/swim.ts`) pulls
`yawDesired` toward whichever of "facing screen-right" or "facing
screen-left" is nearer whenever the fish isn't actively steering toward a
target or avoiding a wall — the art is the point, so a fish mostly presents
its flank; `z` travel happens in gentle diagonal drifts instead of the fish
spending long stretches face-on to the viewer.

**A leg is a full-width crossing.** `crossTargetX` in `sim/swim.ts` aims
every non-hover target at one END of the wander box — the end the fish is
already pointed at while it still has room, the other one once it is inside
`REVERSE_ZONE` — so the fish traverses the tank and changes facing only when
it gets there. This replaced a uniformly random `lerp(minX, maxX, rand())`
target, and three separate things had to change together before the fish
stopped reversing on the spot; all three are easy to reintroduce:

- A random target lands **behind** the fish half the time and only ~W/3 away
  on average, so a reversal happened wherever the fish happened to be.
- Arrival measured `hypot(dx, dz)`, so an unfinished **depth** component
  kept a leg open after the horizontal trip was done: the remaining vector
  was pure `z`, `yaw` sat at ±π/2 and the sprite's facing flip-flopped while
  the fish made no horizontal progress. Arrival is on X alone now, and
  `DEPTH_WANDER` bounds `targetZ` to a wander around the current `z` (same
  reasoning as `VERTICAL_WANDER` for `y`) so depth can never outvote the
  crossing.
- **Hover** steers not at all now (`holdYaw`), not merely inside the
  `nearTarget` freeze radius: its target is a jitter around the fish's own
  position that lands behind it half the time, and the z part of that jitter
  alone could push it past the freeze radius and spin the fish for a 20px
  move.

Mode changes mid-leg keep the crossing (`keepCrossing`) — only arriving
picks a new end — and `verify-aquarium.ts`'s swim trace asserts the mean leg
spans ≥45% of box width, which is the check that would have caught any of
the above. Turn RATE is separate: `TURN_RATE_REVERSE` scales the yaw ceiling
with heading error, so the about-face itself takes ~0.6s rather than the
~2.1s a wall-keyed ceiling gave a mid-tank turn.

**The shared current.** `sim/swim.ts` carries a slow horizontal flow on a
~42s cycle (`CURRENT_FREQ`) that advects every molly together, so the tank
reads as one body of water rather than N independent particles.
`render/scene-layers.tsx` leans decor sway on the _same_ exported signal
(`currentAt`), which is where most of the effect actually lands visually —
plants and fish visibly answering one flow. It's opt-in per caller
(`useV2Swim`'s `currentStrength`, default 0), and `render/creature-layer.tsx`
passes nothing, so the five creature species keep their original independent
motion.

Two things about it are worth not re-learning the hard way, both measured:

- It **advects position, and carries `targetX` with it** — it does not bias
  heading. A first version blended `yawDesired` toward the flow instead, and
  that measurably made the tank _less_ coherent (heading coherence
  0.281 → 0.260): re-aiming every fish the same way marches them into the
  same wall, where wall-avoidance necessarily overrides the current and
  scatters them. Advecting the fish but _not_ its target is also wrong — the
  steering loop is a position controller and simply swims against the drift,
  cancelling it (−20% collective motion).
- Its effect is **invisible in a small sample**. With 12 fish, individual
  wander is an ~89px centroid noise floor that completely masks it; the
  correlation against the current's own signal reads as zero. Averaged over
  400 fish the signal is unambiguous: centroid sway of **66px with the
  current on vs. 10px off**, on the expected ~42s period. Measure it that way
  or you will conclude, wrongly, that it does nothing.

`sim/personality.ts` still derives a few deterministic per-fish traits from
the fish's seed (`boldness`, `restlessness`, `speedFactor`, `depthBias`):
bolder fish get a smaller edge inset, `speedFactor` scales cruise speed, and
`depthBias` narrows/shifts the vertical wander band toward a preferred
depth — these bias `sim/swim.ts`'s own wander box and speed factor, same
role as before, just against 2D V2's own engine now instead of the shared
one.

## Verification

There's no test runner in this repo yet (see `CLAUDE.md`).
`yarn verify:aquarium` (`scripts/verify-aquarium.ts`) is the closest thing —
run it after any change under `fish/` or `scene/`:

- Anatomy invariants for all 8 body/tail/dorsal combos: the body has a real
  peduncle (not barrel-shaped), the body outline and every fin polygon are
  simple (no self-intersection), every "sunk" fin hub lands genuinely inside
  the body by its `sink` value (the buried-root trick actually works), and
  every fin's median tip reaches clearly outside the body (it actually
  shows).
- Body-proportion invariants (art direction, made checkable): aspect ratio
  within a target band per body, crest/belly position, snout bluntness, and
  an on-axis peduncle — see **Art direction** above. Encodes the design
  brief as a real assertion so a future edit can't silently drift the body
  back toward something else.
- A real bake of all 16 colours, every anatomy combo, every life stage —
  through the SAME emitter (`core/emit.ts`) the app draws with, via
  `scripts/lib/skia-node.ts` (CanvasKit-backed Skia running under plain
  Node — the same real `Skia` JS API the device uses, not a mock).
- Spine-warp round-trip accuracy, fold-safety (injectivity budget — measured
  against real bake bounds across a full 24-phase beat sweep, not a guessed
  `nMax` at one phase), padding coverage, and shader-vs-TS-math agreement
  (sampled points, compared against what the compiled SkSL actually produced
  when rendered).
- Scene composition: real pixel occupancy per column (bake the placed
  mid/front decor and read back alpha, not a bbox-width sum — a thin leaning
  driftwood trunk registers its whole canopy span as "blocked" under a bbox
  sum even though almost all of that span is open water) at three canvas
  sizes (390×844, 430×932, 844×390), asserting: mean occupancy, a genuine
  corridor exists, spaciousness (mid+front occupied area vs canvas), the
  tallest mid-layer reach lands near a rule-of-thirds line and not dead
  centre, and left/right decor weight is asymmetric by design.
- A headless swim trace (`sim/swim.ts`, 20 seeds × 60s at 60Hz, no Skia, no
  React): no NaN, positions stay in bounds, yaw never exceeds the steering
  law's own turn-rate ceiling in one step, the edge-on width floor's sign
  never crosses zero, and statistical properties (mean edge-on time, heading
  reversal rate, mean forward speed) averaged across seeds rather than
  asserted per-seed — individual-seed edge-on time varies ~8%-16% by design
  (which target a fish happens to wander toward), so a per-seed assertion
  would flake on that natural spread. The whole trace runs **twice**, with
  the shared current off and on, because the current perturbs position and
  could in principle break the bounds/turn-rate guarantees.
  It also asserts a **straightness index** (net displacement ÷ path length
  over 5s windows) inside the 0.35–0.75 band real cruising fish occupy —
  currently 0.49 off / 0.51 on. This is the check that catches the classic
  steering regression where a persistent heading-relative offset acts as a
  constant turn and every fish quietly starts swimming in circles (that
  failure reads as < 0.15; > 0.9 means they're on rails instead).

`yarn aquarium:preview` renders every colour × life stage + every
body/tail/dorsal combo to `src/docs/aquarium-preview.html`, the same
iteration-loop role `fish:preview` plays for the old pipeline — real bakes,
not an approximation. It also renders a **yaw strip** (the baked fish through
`fish-layer.tsx`'s exact perspective matrix at 9 headings, via
react-native-skia's own `processTransform` against a real canvas — not a
reimplementation) and a **full-scene composite** at 390×844 and 844×390 (the
real composed decor at placed positions, with the swim lane marked) — both
exist specifically because there's no device in this environment to check
the transform math or the composition by eye any other way.

## What's not built yet

- The full behaviour engine (forage/graze/rise/startle modes, point-of-interest
  seeking) — `sim/personality.ts` only biases `sim/swim.ts`'s wander box and
  speed factor, same small slice of "behaviour" as before.
- Per-species current response — the shared current (below) advects every
  molly identically; it doesn't yet vary by body size or personality, and the
  five creature species opt out of it entirely.
- A device-tier quality ladder (drop the shader warp / caustics / god rays on
  low-end hardware). Nothing in this tree has been run on a device yet —
  every check above is headless (Node/CanvasKit). Treat a real device pass as
  outstanding before trusting this further.
- More decor species (cryptocoryne, dwarf hairgrass, java moss) — the
  `scene/gen/` + `scene/compose.ts:GENERATORS` seam is designed for this to be
  additive.
- Independent limb articulation for the swimming/rigid species (an otter's
  paddle-stroke, a turtle's flipper-stroke) — every limb on those species is
  static geometry on a swim-transformed sprite, deliberately cut from this
  pass. The two `crawl` species don't need it: the snail's eye stalks and
  the shrimp's antennae already sway independently (see the "Creatures"
  section's two-part-bake note) via the exact same "one shape, rotate the
  whole piece" trick a limb-kick would use, so the cheapest win in this
  category already shipped.
- A per-variant unlock economy within a species (mirroring molly's
  individually-gated colors) — mitigated instead via one deliberately
  low-weight "chase" variant per species plus Fishdex "seen" tracking, not a
  second unlock system.

## Where fish swim in the pannable tank

On the Tank screen the scene is wider than a portrait phone, and shorter. The
camera opens in the middle. `roamFor` in `render/aquarium-canvas.tsx` limits
swimmers to the opening view while the tank has one fish and widens to the full
scene at ten, so a new tank never looks empty. It also lets them use most of the
open water above the scene. Crawlers ignore it: their track is the glass and sand.
