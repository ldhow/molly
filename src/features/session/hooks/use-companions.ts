import { useMemo } from "react";

import type { SpeciesId } from "@/shared/creature/types";
import { useSpeciesUnlocks } from "@/shared/creature/use-unlocks";
import type { Rarity } from "@/shared/fish/types";
import { useUnlocks } from "@/shared/fish/use-unlocks";
import { minMinutesFor, unlockHint } from "@/shared/lib/roll";

import type { CreatureSelection } from "../types";

export interface Companion {
  key: string;
  selection: CreatureSelection;
  name: string;
  description: string;
  noun: string;
  rarity: Rarity;
  unlocked: boolean;
  unlockHint: string;
  /** Shortest session this one can be raised in. */
  minMinutes: number;
}

/**
 * Everything that can be raised, as one list: molly colours, then the other
 * species. To the person choosing they are the same decision, "who grows this
 * time?", so they aren't split into two pickers. Unlocked ones come first.
 */
export function useCompanions(): Companion[] {
  const { entries: colors } = useUnlocks();
  const { entries: species } = useSpeciesUnlocks();
  return useMemo(() => {
    const all: Companion[] = [
      ...colors.map(({ def, unlocked }) => ({
        key: `molly:${def.id}`,
        selection: { speciesId: "molly" as const, colorId: def.id },
        name: def.name,
        description: def.description,
        noun: "molly",
        rarity: def.rarity,
        unlocked,
        unlockHint: unlockHint(def.unlock),
        minMinutes: minMinutesFor(def.rarity),
      })),
      ...species
        .filter(({ def }) => def.id !== "molly")
        .map(({ def, unlocked }) => ({
          key: def.id,
          selection: { speciesId: def.id as Exclude<SpeciesId, "molly"> },
          name: def.name,
          description: def.description,
          noun: def.copy.noun,
          rarity: def.rarity,
          unlocked,
          unlockHint: unlockHint(def.unlock),
          minMinutes: minMinutesFor(def.rarity),
        })),
    ];
    return [...all.filter((c) => c.unlocked), ...all.filter((c) => !c.unlocked)];
  }, [colors, species]);
}
