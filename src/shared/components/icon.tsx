import { Image, type ColorValue, type ImageStyle, type StyleProp } from "react-native";

import { palette } from "@/shared/constants/theme";

const SOURCES = {
  focus: require("@/assets/images/icons/focus.png"),
  tank: require("@/assets/images/icons/tank.png"),
  stats: require("@/assets/images/icons/stats.png"),
  book: require("@/assets/images/icons/book.png"),
  settings: require("@/assets/images/icons/settings.png"),
  back: require("@/assets/images/icons/back.png"),
  close: require("@/assets/images/icons/close.png"),
  chevron: require("@/assets/images/icons/chevron.png"),
  lock: require("@/assets/images/icons/lock.png"),
  check: require("@/assets/images/icons/check.png"),
  play: require("@/assets/images/icons/play.png"),
  swap: require("@/assets/images/icons/swap.png"),
  bag: require("@/assets/images/icons/bag.png"),
  plant: require("@/assets/images/icons/plant.png"),
  flame: require("@/assets/images/icons/flame.png"),
  bell: require("@/assets/images/icons/bell.png"),
  shield: require("@/assets/images/icons/shield.png"),
  trash: require("@/assets/images/icons/trash.png"),
  star: require("@/assets/images/icons/star.png"),
  mail: require("@/assets/images/icons/mail.png"),
  gift: require("@/assets/images/icons/gift.png"),
  info: require("@/assets/images/icons/info.png"),
  bone: require("@/assets/images/icons/bone.png"),
  flag: require("@/assets/images/icons/flag.png"),
  coin: require("@/assets/images/icons/coin.png"),
} as const;

export type IconName = keyof typeof SOURCES;

type Props = {
  name: IconName;
  size?: number;
  color?: ColorValue;
  style?: StyleProp<ImageStyle>;
};

/** Decorative: whatever contains it carries the accessible label. */
export function Icon({ name, size = 22, color = palette.text, style }: Props) {
  return (
    <Image
      source={SOURCES[name]}
      accessible={false}
      // `coin` is drawn in colour; everything else is white and tinted.
      style={[{ width: size, height: size }, name !== "coin" && { tintColor: color }, style]}
    />
  );
}
