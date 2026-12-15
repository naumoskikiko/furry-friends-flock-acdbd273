import { Stack, useLocalSearchParams } from "expo-router";
import { Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PostCard } from "@/components/PostCard";
import { Text } from "@/components/ui/Text";
import { getPost } from "@/lib/feed-data";
import { readable } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";

export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const post = getPost(id);
  const webHeader = Platform.OS === "web" ? { backgroundColor: colors.background } : undefined;

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: "Photo",
          headerBackButtonDisplayMode: "minimal",
          headerShadowVisible: false,
          headerStyle: webHeader,
          headerTitleStyle: { fontFamily: "Nunito_700Bold" },
          contentStyle: { backgroundColor: colors.background },
        }}
      />
      {post ? (
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          style={{ backgroundColor: colors.background }}
          contentContainerStyle={{ ...readable, paddingTop: space.stack, paddingBottom: insets.bottom + space.group }}
        >
          <PostCard post={post} />
        </ScrollView>
      ) : (
        <View className="flex-1 items-center justify-center bg-background px-margin">
          <Text className="text-center">This photo isn't available.</Text>
        </View>
      )}
    </>
  );
}
