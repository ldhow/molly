import { useRouter, type Href } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CoinChip } from "@/shared/components/coin-chip";
import { EmptyState } from "@/shared/components/empty-state";
import { Icon, type IconName } from "@/shared/components/icon";
import { TankView } from "@/shared/components/tank/tank-view";
import { palette, spacing } from "@/shared/constants/theme";
import { useOwnedFish } from "@/shared/hooks/use-owned-fish";
import { useUserScape } from "@/shared/hooks/use-user-scape";

const ACTIONS: { icon: IconName; label: string; href: Href }[] = [
  { icon: "swap", label: "Manage", href: "/holding-tank" },
  { icon: "plant", label: "Decorate", href: "/decorate" },
  { icon: "bag", label: "Shop", href: "/decor-store" },
  { icon: "coin", label: "Sell", href: "/sell-fish" },
];

export function TankScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { fish, totalCount } = useOwnedFish();
  const userScape = useUserScape();

  return (
    <View style={styles.root}>
      <View style={styles.tank}>
        <TankView
          fish={fish}
          style={StyleSheet.absoluteFill as never}
          userScape={userScape}
          pannable
        />
        <View style={[styles.top, { paddingTop: insets.top + spacing.sm }]} pointerEvents="none">
          <CoinChip />
        </View>
        {totalCount === 0 ? (
          <View style={styles.empty} pointerEvents="none">
            <EmptyState
              icon="tank"
              title="Nobody lives here yet"
              caption="Finish a focus session and your first fish moves in."
            />
          </View>
        ) : null}
      </View>

      {/* Below the tank, not over it: nothing should cover the fish. */}
      <View style={styles.actions}>
        {ACTIONS.map((action) => (
          <Pressable
            key={action.label}
            onPress={() => router.push(action.href)}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            style={({ pressed }) => [styles.action, pressed && styles.pressed]}
          >
            <Icon name={action.icon} size={24} color={palette.text} />
            <Text style={styles.actionLabel}>{action.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.bg },
  tank: { flex: 1, overflow: "hidden", backgroundColor: palette.waterBottom },
  top: { alignItems: "flex-end", paddingHorizontal: spacing.md },
  empty: { ...StyleSheet.absoluteFill, justifyContent: "center" },
  actions: { flexDirection: "row", paddingVertical: spacing.xs },
  action: { flex: 1, alignItems: "center", justifyContent: "center", gap: 4, minHeight: 60 },
  pressed: { opacity: 0.55 },
  actionLabel: { color: palette.textDim, fontSize: 13, fontWeight: "600" },
});
