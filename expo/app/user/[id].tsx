import { Stack, useLocalSearchParams } from "expo-router";
import { Platform, View } from "react-native";

import { ProfileView } from "@/components/ProfileView";
import { Text } from "@/components/ui/Text";
import { getPerson } from "@/lib/feed-data";
import { useThemeColors } from "@/lib/theme";

export default function UserProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const person = getPerson(id);
  const webHeader = Platform.OS === "web" ? { backgroundColor: colors.background } : undefined;

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: person ? `@${person.username}` : "Profile",
          headerBackButtonDisplayMode: "minimal",
          headerShadowVisible: false,
          headerStyle: webHeader,
          headerTitleStyle: { fontFamily: "Nunito_700Bold" },
          contentStyle: { backgroundColor: colors.background },
        }}
      />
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
