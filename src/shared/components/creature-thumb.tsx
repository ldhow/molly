import type { SessionRow } from "@/db/schema";
import { CreaturePreview } from "@/shared/aquarium/render/creature-preview";
import { FishPreview } from "@/shared/aquarium/render/fish-preview";
import { resolveCreature } from "@/shared/creature/resolve";
import { stageForProgress } from "@/shared/fish/life-stage";
import type { LifeStage } from "@/shared/fish/types";

type Props = { row: SessionRow; width: number; height: number };

/** The creature a session row raised, as far as it got. */
export function CreatureThumb({ row, width, height }: Props) {
  const resolved = resolveCreature(row);
  if (resolved.speciesId !== "molly") {
    return (
      <CreaturePreview
        speciesId={resolved.speciesId}
        variant={resolved.variant}
        width={width}
        height={height}
      />
    );
  }
  const stage: LifeStage =
    row.outcome === "completed" ? "adult" : stageForProgress(deathProgress(row));
  return <FishPreview traits={resolved.traits} stage={stage} width={width} height={height} />;
}

/** How far through the planned session the fish got before it died. */
function deathProgress(row: SessionRow): number {
  const total = row.plannedMinutes * 60_000;
  if (total <= 0) return 0;
  return Math.min(1, Math.max(0, (row.endedAt - row.startedAt) / total));
}
