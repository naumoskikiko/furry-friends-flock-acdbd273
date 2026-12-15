import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { initialsOf } from "@/lib/feed-data";

/** A person, shown by their initials on the app's quiet fill. */
export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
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
