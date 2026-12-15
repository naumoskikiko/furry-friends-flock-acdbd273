import { Stack } from "expo-router";
import { Platform } from "react-native";

import { useThemeColors } from "@/lib/theme";

/** The native bar of a pushed screen: its title in the app's face, back as the system draws it. */
export function ScreenHeader({ title }: { title: string }) {
  const colors = useThemeColors();
  return (
    <Stack.Screen
      options={{
        headerShown: true,
        title,
        headerBackButtonDisplayMode: "minimal",
        headerShadowVisible: false,
        headerStyle: Platform.OS === "web" ? { backgroundColor: colors.background } : undefined,
        headerTitleStyle: { fontFamily: "Nunito_700Bold" },
        contentStyle: { backgroundColor: colors.background },
      }}
    />
  );
}
