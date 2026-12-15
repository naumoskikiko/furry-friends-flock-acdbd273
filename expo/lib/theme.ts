import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// PetKeep: every photo wears its pet's name tag. Type: Nunito. Motion verb: bound.
// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#ffffff",
    foreground: "#2b1f17",
    card: "#faf7f5",
    cardForeground: "#2b1f17",
    primary: "#eb6a12",
    primaryForeground: "#2b1f17",
    secondary: "#f4f0ed",
    secondaryForeground: "#2b1f17",
    muted: "#f4f0ed",
    mutedForeground: "#6e625a",
    destructive: "#c81e1e",
    destructiveForeground: "#ffffff",
    border: "#e8e3df",
    input: "#f4f0ed",
    keep: "#4f7a2a",
    brandPet: "#f47b25",
    brandKeep: "#688d35",
  },
  dark: {
    background: "#14100d",
    foreground: "#faf5f0",
    card: "#1f1a16",
    cardForeground: "#faf5f0",
    primary: "#f58a3a",
    primaryForeground: "#21140a",
    secondary: "#2b2520",
    secondaryForeground: "#faf5f0",
    muted: "#2b2520",
    mutedForeground: "#b0a59c",
    destructive: "#ff6358",
    destructiveForeground: "#000000",
    border: "#38312b",
    input: "#2b2520",
    keep: "#a3cc78",
    brandPet: "#f58a3a",
    brandKeep: "#9cc76f",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
