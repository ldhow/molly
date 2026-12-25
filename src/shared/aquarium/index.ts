// Public surface of the aquarium renderer. Consumers outside this tree
// should only ever import from here (or from a `render/*` component
// directly) — never reach into `core/`, `fish/`, or `scene/` from elsewhere.
export { AquariumCanvas, type AquariumFish } from "./render/aquarium-canvas";

// The scene vocabulary `@/shared/decor` builds a user's tank from. `composeScene`
// is exported too so the Decorate screen can hit-test a tap against the SAME
// geometry the canvas draws. Dependency-free, so this costs nothing to call
// outside the render path.
export { composeScene, type PlacedPiece } from "./scene/compose";
export type { Placement, SceneLayer, SceneTheme, SpeciesId } from "./scene/types";
