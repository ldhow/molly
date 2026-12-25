import { StyleSheet, Text, View } from "react-native";

import { fonts, palette, spacing } from "@/shared/constants/theme";

import { Icon, type IconName } from "./icon";

type Props = {
  icon: IconName;
  title: string;
  caption?: string;
};

export function EmptyState({ icon, title, caption }: Props) {
  return (
    <View style={styles.root}>
      <Icon name={icon} size={40} color={palette.aqua} />
      <Text style={styles.title}>{title}</Text>
      {caption ? <Text style={styles.caption}>{caption}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    padding: spacing.xl,
  },
  title: {
    color: palette.text,
    fontFamily: fonts.display,
    fontSize: 20,
    lineHeight: 28,
    textAlign: "center",
  },
  caption: { color: palette.textDim, fontSize: 15, textAlign: "center", lineHeight: 21 },
});
