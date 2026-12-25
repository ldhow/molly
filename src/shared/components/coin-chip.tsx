import { StyleSheet, Text, View } from "react-native";

import { fonts, palette, radius, spacing } from "@/shared/constants/theme";
import { useCoinBalance } from "@/shared/hooks/use-coin-balance";

import { Icon } from "./icon";

export function CoinChip() {
  const { balance, isLoading } = useCoinBalance();
  if (isLoading) return null;

  return (
    <View style={styles.chip} accessible accessibilityLabel={`${balance} coins`}>
      <Icon name="coin" size={20} />
      <Text style={styles.text}>{balance.toLocaleString()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: palette.scrim,
    borderRadius: radius.pill,
    paddingLeft: spacing.sm,
    paddingRight: spacing.md - 2,
    height: 36,
  },
  text: {
    color: palette.accent,
    fontFamily: fonts.display,
    fontSize: 17,
    lineHeight: 24,
    fontVariant: ["tabular-nums"],
  },
});
