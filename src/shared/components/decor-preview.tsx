import { Image } from "expo-image";
import { View } from "react-native";

import { decorSourceKey, getDecorSource } from "@/shared/aquarium/render/decor-cache";
import { useBakedSource } from "@/shared/aquarium/render/use-baked-source";
import type { DecorItemDef } from "@/shared/decor/types";

interface Props {
  def: DecorItemDef;
  size: number;
}

/** A decor item's thumbnail — the same drawn art the tank shows, baked once and cached. */
export function DecorPreview({ def, size }: Props) {
  const source = useBakedSource(decorSourceKey(def.art), () => getDecorSource(def.art));
  if (!source) return <View style={{ width: size, height: size }} />;
  return (
    <Image
      source={source.uri}
      style={{ width: size, height: size }}
      contentFit="contain"
      transition={0}
      cachePolicy="memory"
      accessibilityLabel={def.name}
    />
  );
}
