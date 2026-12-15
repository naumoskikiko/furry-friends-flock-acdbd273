import { Image } from "expo-image";
import type { AndroidSymbol, SFSymbol } from "expo-symbols";
import { SymbolView } from "expo-symbols";
import { View } from "react-native";

import { symbolProps } from "@/lib/symbols";
import { hairline, useThemeColors } from "@/lib/theme";

type ThumbProps = {
  uri: string | null;
  width: number;
  height?: number;
  radius: number;
  /** Stands in when the thing has no photo. */
  sf: SFSymbol;
  android: AndroidSymbol;
};

/** A thing's photo, or its symbol in Keep olive on the quiet fill when it has none. */
export function Thumb({ uri, width, height = width, radius, sf, android }: ThumbProps) {
  const colors = useThemeColors();
  const frame = { width, height, borderRadius: radius, borderWidth: hairline, borderColor: colors.border };
  if (uri) return <Image source={{ uri }} contentFit="cover" transition={200} style={frame} />;
  return (
    <View style={frame} className="items-center justify-center bg-secondary">
      <SymbolView {...symbolProps(sf, { android })} size={Math.min(width, height) * 0.4} tintColor={colors.keep} />
    </View>
  );
}
