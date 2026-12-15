import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";

import { ProfileView } from "@/components/ProfileView";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Text } from "@/components/ui/Text";
import { getPerson } from "@/lib/feed-data";
import { useThemeColors } from "@/lib/theme";

export default function UserProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const person = getPerson(id);

  return (
    <>
      <ScreenHeader title={person ? `@${person.username}` : "Profile"} />
      {person ? (
        <ProfileView person={person} />
      ) : (
        <View className="flex-1 items-center justify-center bg-background px-margin">
          <Text className="text-center">This profile isn't available.</Text>
        </View>
      )}
    </>
  );
}
