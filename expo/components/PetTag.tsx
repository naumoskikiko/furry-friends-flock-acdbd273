import { SymbolView } from "expo-symbols";
import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

/** PetKeep's mark: every photo wears its pet's name tag, a paw and the name in Keep olive. */
export function PetTag({ name }: { name: string }) {
  const colors = useThemeColors();
  return (
    <View className="flex-row items-center gap-inline" accessibilityLabel={`Pet: ${name}`}>
      <SymbolView {...symbolProps("pawprint.fill")} size={15} tintColor={colors.keep} />
      <Text className="font-heavy text-[15px] leading-[20px] text-keep">{name}</Text>
    </View>
  );
}
