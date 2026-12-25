import { getSpeciesDef, standardVariant } from "@/shared/creature/catalog";
import { standardTraits } from "@/shared/fish/catalog";
import type { LifeStage } from "@/shared/fish/types";
import { seedFromString } from "@/shared/lib/seed";
import type { AnyTankFish } from "@/shared/lib/tank-fish";

import type { CreatureSelection } from "../types";

/** A selection as something the tank can draw, before any traits are rolled. */
export function previewFish(
  selection: CreatureSelection,
  key: string,
  stage: LifeStage = "adult",
  growth = 1,
): AnyTankFish {
  const common = { key, stage, status: "alive" as const, seed: seedFromString(key) };
  return selection.speciesId === "molly"
    ? {
        ...common,
        speciesId: "molly",
        traits: standardTraits(selection.colorId),
        scale: growth,
      }
    : {
        ...common,
        speciesId: selection.speciesId,
        variant: standardVariant(selection.speciesId),
        scale: getSpeciesDef(selection.speciesId).sizeRatio * growth,
      };
}
