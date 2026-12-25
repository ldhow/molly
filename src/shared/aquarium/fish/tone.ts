// Hue-aware tints for lighting the fish.
//
// Mixing toward pure black or white greys a colour out as it shades it.
// Shadows underwater go cool and deep, lit skin goes warm, so every lighting
// layer in `bake-fish.ts` picks its colours here instead.
//
// Dependency-free: no React/RN/Skia. Runs under plain Node.

import type { ColorDef } from "@/shared/fish/types";
import { hexToHsl, mix, relativeLuminance, withS } from "@/shared/lib/color";

const COOL_DARK = [14, 12, 42] as const;
const WARM_LIGHT = [255, 249, 226] as const;

export const shade = (hex: string, t: number) => mix(hex, COOL_DARK, t);
export const glow = (hex: string, t: number) => mix(hex, WARM_LIGHT, t);

/** A line colour that stays visible on `hex`: darker on light skin, lighter on near-black. */
export function lineOn(hex: string, t: number): string {
  return relativeLuminance(hex) < 0.03 ? mix(hex, [150, 170, 205], t * 0.6) : shade(hex, t);
}

/** Lifts saturation a little; near-greys are left alone so silver stays silver. */
function vivid(hex: string): string {
  const { s } = hexToHsl(hex);
  return s < 0.12 ? hex : withS(hex, Math.min(1, s * 1.12 + 0.03));
}

export function vividPalette(p: ColorDef["palette"]): ColorDef["palette"] {
  return {
    back: vivid(p.back),
    mid: vivid(p.mid),
    belly: vivid(p.belly),
    fin: vivid(p.fin),
    finRay: vivid(p.finRay),
  };
}
