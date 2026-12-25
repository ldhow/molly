import { StyleSheet, Text, View } from "react-native";

import { Icon, type IconName } from "@/shared/components/icon";
import { fonts, palette, radius, spacing } from "@/shared/constants/theme";

type Props = {
  label: string;
  value: string;
  icon?: IconName;
};

export function StatCard({ label, value, icon }: Props) {
  return (
    <View style={styles.card} accessible accessibilityLabel={`${label}: ${value}`}>
      <View style={styles.row}>
        {icon ? <Icon name={icon} size={20} color={palette.accent} /> : null}
        <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
          {value}
        </Text>
      </View>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: palette.surface,
    borderRadius: radius.md,
    borderCurve: "continuous",
    paddingVertical: spacing.sm + 4,
    paddingHorizontal: spacing.md,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
  value: { color: palette.text, fontFamily: fonts.display, fontSize: 26, lineHeight: 36 },
  label: { color: palette.textDim, fontSize: 14 },
});
