import { useCallback, useMemo, useState } from "react";
import { FlatList, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { Icon } from "@/shared/components/icon";
import { RarityTag } from "@/shared/components/rarity-tag";
import { ScreenContainer } from "@/shared/components/screen-container";
import { ScreenHeader } from "@/shared/components/screen-header";
import { fonts, palette, radius, spacing } from "@/shared/constants/theme";
import { useSpeciesUnlocks } from "@/shared/creature/use-unlocks";
import { resolveCreature } from "@/shared/creature/resolve";
import type { SpeciesId } from "@/shared/creature/types";
import { BODY_DEFS, DORSAL_DEFS, standardTraits, TAIL_DEFS } from "@/shared/fish/catalog";
import type { Rarity } from "@/shared/fish/types";
import { useUnlocks } from "@/shared/fish/use-unlocks";
import { useSessionsQuery } from "@/shared/hooks/use-sessions-query";
import { unlockHint } from "@/shared/lib/roll";

import { FishdexCard, type CardSubject } from "../components/fishdex-card";
import {
  creatureTarget,
  mollyTarget,
  SwimPreviewSheet,
  type SwimPreviewTarget,
} from "../components/swim-preview-sheet";

interface Entry {
  id: string;
  subject: CardSubject;
  name: string;
  rarity: Rarity;
  unlocked: boolean;
  hint: string;
  target: SwimPreviewTarget;
}

interface Shape {
  key: string;
  name: string;
  rarity: Rarity;
  chance: number;
  collected: boolean;
}

/**
 * The collection. Colours are met by unlocking them; another species' variants
 * are met by raising one, since which variant you get is a roll.
 */
export function FishdexScreen() {
  const { entries: colors } = useUnlocks();
  const { entries: species } = useSpeciesUnlocks();
  const { data: rows } = useSessionsQuery();
  const { width } = useWindowDimensions();
  const numColumns = width >= 700 ? 4 : 2;
  // One preview at a time: the sheet mounts a live canvas, unlike the grid.
  const [preview, setPreview] = useState<SwimPreviewTarget | null>(null);

  const seen = useMemo(() => {
    const variants = new Set<string>();
    const shapes = new Set<string>();
    for (const row of rows ?? []) {
      if (row.outcome !== "completed") continue;
      const resolved = resolveCreature(row);
      if (resolved.speciesId === "molly") {
        shapes.add(`body:${resolved.traits.body}`);
        shapes.add(`tail:${resolved.traits.tail}`);
        shapes.add(`dorsal:${resolved.traits.dorsal}`);
      } else {
        variants.add(`${resolved.speciesId}:${resolved.variant}`);
      }
    }
    return { variants, shapes };
  }, [rows]);

  const entries = useMemo<Entry[]>(() => {
    const mollies = colors.map(({ def, unlocked }) => ({
      id: `molly:${def.id}`,
      subject: { kind: "molly" as const, colorId: def.id },
      name: def.name,
      rarity: def.rarity,
      unlocked,
      hint: unlockHint(def.unlock),
      target: mollyTarget({
        colorId: def.id,
        traits: standardTraits(def.id),
        title: def.name,
        subtitle: def.description,
        rarity: def.rarity,
      }),
    }));
    const creatures = species
      .filter(({ def }) => def.id !== "molly")
      .flatMap(({ def, unlocked }) =>
        def.variants.map((variant) => {
          const speciesId = def.id as Exclude<SpeciesId, "molly">;
          const name = `${variant.name} ${def.name}`;
          return {
            id: `${def.id}:${variant.id}`,
            subject: { kind: "creature" as const, speciesId, variant: variant.id },
            name,
            rarity: variant.rarity,
            unlocked: seen.variants.has(`${def.id}:${variant.id}`),
            hint: unlocked ? `Raise a ${def.copy.noun} and hope` : unlockHint(def.unlock),
            target: creatureTarget({
              speciesId,
              variant: variant.id,
              title: name,
              subtitle: def.description,
              rarity: variant.rarity,
            }),
          };
        }),
      );
    return [...mollies, ...creatures];
  }, [colors, species, seen]);

  const shapes = useMemo<Shape[]>(
    () =>
      [
        ...BODY_DEFS.map((def) => ({ axis: "body", label: `${def.name} body`, def })),
        ...TAIL_DEFS.map((def) => ({ axis: "tail", label: `${def.name} tail`, def })),
        ...DORSAL_DEFS.map((def) => ({ axis: "dorsal", label: `${def.name} back fin`, def })),
      ].map(({ axis, label, def }) => ({
        key: `${axis}:${def.id}`,
        name: label,
        rarity: def.rarity,
        chance: def.weight,
        collected: seen.shapes.has(`${axis}:${def.id}`),
      })),
    [seen],
  );

  const open = useCallback(
    (id: string) => setPreview(entries.find((entry) => entry.id === id)?.target ?? null),
    [entries],
  );
  const met = entries.filter((entry) => entry.unlocked).length;

  return (
    <ScreenContainer>
      <FlatList
        key={numColumns}
        data={entries}
        keyExtractor={(entry) => entry.id}
        numColumns={numColumns}
        columnWrapperStyle={styles.column}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <ScreenHeader
            title="Collection"
            subtitle={`${met} of ${entries.length} met. Tap one to watch it swim.`}
          />
        }
        renderItem={({ item }) => (
          <FishdexCard
            id={item.id}
            subject={item.subject}
            name={item.name}
            rarity={item.rarity}
            unlocked={item.unlocked}
            hint={item.hint}
            onPress={open}
          />
        )}
        ListFooterComponent={
          <View style={styles.shapes}>
            <Text style={styles.sectionTitle}>Molly shapes</Text>
            <Text style={styles.sectionHint}>
              Every molly you raise rolls its own body, tail and back fin.
            </Text>
            {shapes.map((shape) => (
              <View
                key={shape.key}
                style={styles.shape}
                accessible
                accessibilityLabel={`${shape.name}, ${shape.chance} percent chance, ${
                  shape.collected ? "collected" : "not collected yet"
                }`}
              >
                <Icon
                  name={shape.collected ? "check" : "lock"}
                  size={18}
                  color={shape.collected ? palette.success : palette.textFaint}
                />
                <Text style={styles.shapeName}>{shape.name}</Text>
                <RarityTag rarity={shape.rarity} />
                <Text style={styles.chance}>{shape.chance}%</Text>
              </View>
            ))}
          </View>
        }
        contentContainerStyle={styles.list}
      />
      <SwimPreviewSheet target={preview} onClose={() => setPreview(null)} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  list: { paddingBottom: spacing.xl },
  column: { gap: spacing.sm + 4, marginBottom: spacing.sm + 4 },
  shapes: { marginTop: spacing.md, gap: spacing.xs },
  sectionTitle: { color: palette.text, fontFamily: fonts.display, fontSize: 20, lineHeight: 28 },
  sectionHint: {
    color: palette.textDim,
    fontSize: 15,
    lineHeight: 21,
    marginBottom: spacing.xs,
  },
  shape: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 4,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: palette.surface,
  },
  shapeName: { flex: 1, color: palette.text, fontSize: 16 },
  chance: {
    width: 40,
    color: palette.textDim,
    fontSize: 14,
    textAlign: "right",
    fontVariant: ["tabular-nums"],
  },
});
