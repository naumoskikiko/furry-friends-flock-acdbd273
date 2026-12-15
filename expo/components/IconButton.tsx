import type { AndroidSymbol, SFSymbol } from "expo-symbols";
import { SymbolView } from "expo-symbols";
import { Pressable } from "react-native";

import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

/** A symbol to tap, never smaller than a fingertip. */
export function IconButton({ label, sf, android, onPress }: { label: string; sf: SFSymbol; android: AndroidSymbol; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:bg-secondary"
    >
      <SymbolView {...symbolProps(sf, { android })} size={24} tintColor={colors.foreground} />
    </Pressable>
  );
}
