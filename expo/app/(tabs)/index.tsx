import { Link } from "expo-router";
import { FlatList, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/Avatar";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { PostCard } from "@/components/PostCard";
import { Text } from "@/components/ui/Text";
import { Wordmark } from "@/components/Wordmark";
import { feedFor, ME, PEOPLE, type Person } from "@/lib/feed-data";
import { READABLE_WIDTH } from "@/lib/layout";
import { useSocial } from "@/lib/social";
import { space, useThemeColors } from "@/lib/theme";

const others = PEOPLE.filter((person) => person.id !== ME);

function PersonChip({ person }: { person: Person }) {
  const first = person.fullName.split(" ")[0] ?? person.fullName;
  return (
    <Link href={{ pathname: "/user/[id]", params: { id: person.id } }} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${person.fullName}'s profile`}
        className="w-[72px] items-center gap-inline active:opacity-70"
      >
        <Avatar name={person.fullName} size={60} />
        <Text variant="caption" className="text-foreground">
          {first}
        </Text>
      </Pressable>
    </Link>
  );
}

export default function FeedScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const { following } = useSocial();
  const posts = feedFor(following);

  const header = (
    <View className="gap-inset pb-inset">
      <View className="items-center">
        <Wordmark />
      </View>
      <FlatList
        horizontal
        data={others}
        keyExtractor={(person) => person.id}
        renderItem={({ item }) => <PersonChip person={item} />}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: space.inset, gap: space.inline }}
      />
    </View>
  );

  return (
    <FlatList
      data={posts}
      keyExtractor={(post) => post.id}
      renderItem={({ item }) => <PostCard post={item} />}
      ListHeaderComponent={header}
      ListEmptyComponent={
        <View className="items-center gap-stack px-margin pt-pause">
          <Text variant="subtitle" className="text-center">
            Your feed is quiet
          </Text>
          <Text variant="caption" className="text-center text-[15px] leading-[20px]">
            Tap someone above and follow them to see their pets here.
          </Text>
        </View>
      }
      ListFooterComponent={
        posts.length > 0 ? (
          <Text variant="caption" className="px-margin text-center">
            Example posts
          </Text>
        ) : undefined
      }
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{
        width: "100%",
        maxWidth: READABLE_WIDTH,
        alignSelf: "center",
        paddingTop: Platform.OS === "ios" ? space.stack : insets.top + space.stack,
        paddingBottom: clearance + space.group,
      }}
    />
  );
}
