// The one tank every screen draws. It used to choose between the 2D renderer
// and an experimental 3D one; the app ships 2D only. The 3D scene still lives
// next to this file for the browser tools (`yarn tank:design`), but nothing the
// app imports reaches it, so neither three.js nor expo-gl is in the build.
import type { ViewStyle } from "react-native";

import { AquariumCanvas, type SceneTheme } from "@/shared/aquarium";
import type { AnyTankFish } from "@/shared/lib/tank-fish";

interface Props {
  fish: AnyTankFish[];
  mode?: "tank" | "center";
  style?: ViewStyle;
  background?: "full" | "plain";
  shrinkToTankScale?: boolean;
  userScape?: SceneTheme | null;
  pannable?: boolean;
  highlightId?: string | null;
}

/** Every prop is forwarded; see `AquariumCanvas` for what each one does. */
export function TankView(props: Props) {
  return <AquariumCanvas {...props} />;
}
