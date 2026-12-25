// Draws a composed procedural scene the way `render/scene-layers.tsx` does on
// device: one bake per piece, hazed by depth band. Shared by the preview and
// the design editor so neither can drift from what the app shows.

import { bakeNodes } from "@/shared/aquarium/core/bake";
import { inflateBox } from "@/shared/aquarium/core/ir";
import { GENERATORS, type ComposedScene } from "@/shared/aquarium/scene/compose";
import { decorTintMatrix } from "@/shared/aquarium/scene/depth";
import type { SceneLayer } from "@/shared/aquarium/scene/types";

import type { loadSkiaNode } from "./skia-node";

type SkiaNode = Awaited<ReturnType<typeof loadSkiaNode>>;
type Canvas = ReturnType<NonNullable<ReturnType<SkiaNode["Surface"]["Make"]>>["getCanvas"]>;

const LAYER_ORDER: SceneLayer[] = [
  "far",
  "back",
  "backMid",
  "mid",
  "frontMid",
  "front",
  "frontMost",
];
const PAD = 6;

export function drawDecor(Skia: SkiaNode, canvas: Canvas, scene: ComposedScene): void {
  for (const layer of LAYER_ORDER) {
    for (const piece of scene.pieces) {
      if (piece.layer !== layer) continue;
      const generated = GENERATORS[piece.species]({
        seed: piece.seed,
        scale: piece.scale,
        attachTo:
          piece.attachAngleDeg !== undefined
            ? { x: 0, y: 0, angleDeg: piece.attachAngleDeg }
            : undefined,
        mirror: piece.mirror,
      });
      const bounds = inflateBox(generated.bbox, PAD);
      const baked = bakeNodes(Skia, generated.nodes, bounds, 2);
      if (!baked) continue;
      const paint = Skia.Paint();
      const haze = decorTintMatrix(layer, piece.species);
      if (haze) paint.setColorFilter(Skia.ColorFilter.MakeMatrix(haze));
      canvas.drawImageRect(
        baked.image,
        Skia.XYWHRect(0, 0, baked.image.width(), baked.image.height()),
        Skia.XYWHRect(
          piece.worldX + bounds.x,
          piece.worldY + bounds.y,
          bounds.width,
          bounds.height,
        ),
        paint,
      );
    }
  }
}
