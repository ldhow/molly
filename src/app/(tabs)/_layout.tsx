import { Tabs } from "expo-router";
import type { ColorValue } from "react-native";

import { Icon, type IconName } from "@/shared/components/icon";
import { palette } from "@/shared/constants/theme";

const icon = (name: IconName) =>
  function TabIcon({ color }: { color: ColorValue }) {
    return <Icon name={name} size={24} color={color} />;
  };

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.accent,
        tabBarInactiveTintColor: palette.textFaint,
        tabBarLabelStyle: { fontSize: 12, fontWeight: "600" },
        tabBarStyle: { backgroundColor: palette.surface, borderTopWidth: 0, elevation: 0 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Focus", tabBarIcon: icon("focus") }} />
      <Tabs.Screen name="tank" options={{ title: "Tank", tabBarIcon: icon("tank") }} />
      <Tabs.Screen name="fishdex" options={{ title: "Collection", tabBarIcon: icon("book") }} />
      <Tabs.Screen name="stats" options={{ title: "Stats", tabBarIcon: icon("stats") }} />
      <Tabs.Screen
        name="test"
        options={{ title: "Test", tabBarIcon: icon("info"), href: __DEV__ ? undefined : null }}
      />
    </Tabs>
  );
}
