import { Text } from "react-native";

import { useThemeColors } from "@/lib/theme";

/** The two-tone PETKEEP wordmark: Pet in orange, Keep in olive, one word. */
export function Wordmark({ size = 22 }: { size?: number }) {
  const colors = useThemeColors();
  return (
    <Text
      accessibilityRole="header"
      accessibilityLabel="PetKeep"
      style={{ fontFamily: "Nunito_900Black", fontSize: size, lineHeight: size * 1.25, letterSpacing: size * 0.04 }}
    >
      <Text style={{ color: colors.brandPet }}>PET</Text>
      <Text style={{ color: colors.brandKeep }}>KEEP</Text>
    </Text>
  );
}
