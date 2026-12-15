import { SymbolView } from "expo-symbols";
import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

/** A rating out of five beside its star. */
export function Rating({ value }: { value: number }) {
  const colors = useThemeColors();
  return (
    <View className="flex-row items-center gap-inline" accessibilityLabel={`Rated ${value.toFixed(1)} out of 5`}>
      <SymbolView {...symbolProps("star.fill")} size={14} tintColor={colors.primary} />
      <Text className="font-strong text-[15px] leading-[20px]" style={{ fontVariant: ["tabular-nums"] }}>
        {value.toFixed(1)}
      </Text>
    </View>
  );
}
