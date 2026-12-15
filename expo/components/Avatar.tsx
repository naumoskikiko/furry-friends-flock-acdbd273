import { Image } from "expo-image";
import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { initialsOf } from "@/lib/feed-data";

/** A person: their photo, or their initials on the app's quiet fill when they have none. */
export function Avatar({ name, size = 40, uri }: { name: string; size?: number; uri?: string | null }) {
  if (uri) {
    return (
      <Image
        source={{ uri }}
        accessibilityLabel={name}
        contentFit="cover"
        transition={150}
        style={{ width: size, height: size, borderRadius: size / 2 }}
      />
    );
  }
  return (
    <View
      accessibilityLabel={name}
      className="items-center justify-center bg-secondary"
      style={{ width: size, height: size, borderRadius: size / 2 }}
    >
      <Text className="font-heavy text-foreground" style={{ fontSize: size * 0.36, lineHeight: size * 0.5 }}>
        {initialsOf(name)}
      </Text>
    </View>
  );
}
