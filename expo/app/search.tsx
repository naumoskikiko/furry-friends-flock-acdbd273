import { Image } from "expo-image";
import { Link, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/Avatar";
import { LoadProblemView, SkeletonRows } from "@/components/LoadStates";
import { Rating } from "@/components/Rating";
import { ScreenHeader } from "@/components/ScreenHeader";
import { SignInPrompt } from "@/components/SignInPrompt";
import { Thumb } from "@/components/Thumb";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { useSession } from "@/lib/account";
import { listPlaces, type ListPlacesOutput, searchPeople, type SearchPeopleOutput, searchPosts, type SearchPostsOutput, startConversation } from "@/lib/api.gen";
import { READABLE_WIDTH, useColumns } from "@/lib/layout";
import { placeKind } from "@/lib/places";
import { radius, space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";
import { cn } from "@/lib/utils";

type Tab = "users" | "places" | "posts";
type Person = SearchPeopleOutput["people"][number];
type Place = ListPlacesOutput["places"][number];
type Post = SearchPostsOutput["posts"][number];

const TABS: { tab: Tab; label: string }[] = [
  { tab: "users", label: "Users" },
  { tab: "places", label: "Places" },
  { tab: "posts", label: "Posts" },
];
const GRID_GAP = 4;

function Nothing({ text }: { text: string }) {
  return (
    <Text variant="caption" className="px-margin pt-pause text-center text-[15px] leading-[20px]">
      {text}
    </Text>
  );
}

export default function SearchScreen() {
  const params = useLocalSearchParams<{ q?: string; tab?: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const toast = useToast();
  const { session } = useSession();
  const signedIn = session != null;
  const q = (params.q ?? "").trim().replace(/^@/, "");
  const [tab, setTab] = useState<Tab>(params.tab === "places" || params.tab === "posts" ? params.tab : "users");
  const [messaging, setMessaging] = useState<string | undefined>(undefined);
  const { columns, width } = useColumns(96, GRID_GAP);
  const peopleReady = signedIn && q.length >= 2;
  const postsReady = signedIn && q.length >= 1;

  const people = useLoad(`people:${peopleReady ? q : ""}`, () => (peopleReady ? searchPeople({ q }) : Promise.resolve({ people: [] })));
  const places = useLoad(`places:${q}`, () => (q ? listPlaces({ q }) : Promise.resolve({ places: [] })));
  const posts = useLoad(`posts:${postsReady ? q : ""}`, () => (postsReady ? searchPosts({ q }) : Promise.resolve({ posts: [] })));

  const counts: Record<Tab, number | undefined> = {
    users: signedIn ? people.data?.people.length : undefined,
    places: places.data?.places.length,
    posts: signedIn ? posts.data?.posts.length : undefined,
  };

  const message = async (person: Person) => {
    if (messaging) return;
    setMessaging(person.userId);
    try {
      const { conversationId } = await startConversation({ userId: person.userId });
      router.push({ pathname: "/chat/[id]", params: { id: conversationId } });
    } catch {
      toast.show({ message: `The chat with ${person.name} couldn't be opened. Try again.` });
    } finally {
      setMessaging(undefined);
    }
  };

  const header = (
    <View className="flex-row gap-stack px-margin pb-item pt-stack">
      {TABS.map((item) => {
        const selected = item.tab === tab;
        const count = counts[item.tab];
        return (
          <Pressable
            key={item.tab}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => setTab(item.tab)}
            className={cn("min-h-[44px] items-center justify-center rounded-full px-4 active:opacity-80", selected ? "bg-foreground" : "bg-secondary")}
          >
            <Text className={cn("font-strong text-[15px] leading-[20px]", selected ? "text-background" : "text-foreground")}>
              {count === undefined ? item.label : `${item.label} (${count})`}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  const list = { users: people, places, posts }[tab];
  const needsAccount = tab !== "places" && !signedIn;
  const empty = needsAccount ? (
    <SignInPrompt
      title={tab === "users" ? "Sign in to find people" : "Sign in to search posts"}
      detail={tab === "users" ? "People on PetKeep can be searched once you're signed in." : "Posts can be searched once you're signed in."}
    />
  ) : list.problem ? (
    <LoadProblemView what="The results" problem={list.problem} onRetry={list.reload} />
  ) : list.loading ? (
    <SkeletonRows />
  ) : (
    <Nothing text={tab === "users" ? "No users found" : tab === "places" ? "No places found" : "No posts found"} />
  );

  const shared = {
    ListHeaderComponent: header,
    ListEmptyComponent: empty,
    contentInsetAdjustmentBehavior: "automatic" as const,
    style: { backgroundColor: colors.background },
  };
  const container = { width: "100%" as const, maxWidth: READABLE_WIDTH, alignSelf: "center" as const, paddingBottom: insets.bottom + space.group };
  const ready = !needsAccount && !list.problem;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader title={`Results for "${q}"`} />
      {tab === "users" ? (
        <FlatList<Person>
          {...shared}
          data={ready ? (people.data?.people ?? []) : []}
          keyExtractor={(person) => person.userId}
          contentContainerStyle={container}
          renderItem={({ item: person }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Message ${person.name}`}
              onPress={() => void message(person)}
              className="min-h-[68px] flex-row items-center gap-item px-margin py-stack active:bg-secondary"
              style={{ opacity: messaging && messaging !== person.userId ? 0.5 : 1 }}
            >
              <Avatar name={person.name} uri={person.avatarUrl} size={48} />
              <View className="flex-1">
                <Text numberOfLines={1} className="font-strong">
                  {person.name}
                </Text>
                {person.username ? <Text variant="caption">@{person.username}</Text> : null}
              </View>
              <Text className="font-strong text-[15px] leading-[20px] text-primary">Message</Text>
            </Pressable>
          )}
        />
      ) : tab === "places" ? (
        <FlatList<Place>
          {...shared}
          data={ready ? (places.data?.places ?? []) : []}
          keyExtractor={(place) => place.id}
          contentContainerStyle={container}
          renderItem={({ item: place }) => {
            const kind = placeKind(place.category);
            return (
              <Link href={{ pathname: "/place/[id]", params: { id: place.id } }} asChild>
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel={`${place.name}, ${kind.label}`}
                  className="min-h-[68px] flex-row items-center gap-item px-margin py-stack active:bg-secondary"
                >
                  <Thumb uri={place.imageUrl} width={48} radius={radius.control} sf={kind.sf} android={kind.android} />
                  <View className="flex-1">
                    <Text numberOfLines={1} className="font-strong">
                      {place.name}
                    </Text>
                    <Text variant="caption">{kind.label}</Text>
                  </View>
                  {place.rating != null ? <Rating value={place.rating} /> : null}
                </Pressable>
              </Link>
            );
          }}
        />
      ) : (
        <FlatList<Post>
          {...shared}
          key={columns}
          numColumns={columns}
          data={ready ? (posts.data?.posts ?? []) : []}
          keyExtractor={(post) => post.id}
          columnWrapperStyle={columns > 1 ? { gap: GRID_GAP, paddingHorizontal: space.margin } : undefined}
          contentContainerStyle={{ ...container, gap: GRID_GAP }}
          renderItem={({ item: post }) =>
            post.imageUrl ? (
              <Image
                source={{ uri: post.imageUrl }}
                contentFit="cover"
                transition={150}
                accessibilityLabel={post.caption ?? "Post"}
                style={{ width, height: width, borderRadius: 6, backgroundColor: colors.secondary }}
              />
            ) : (
              <View className="items-center justify-center bg-secondary p-stack" style={{ width, height: width, borderRadius: 6 }}>
                <Text variant="caption" numberOfLines={4} className="text-center">
                  {post.caption ?? "Post"}
                </Text>
              </View>
            )
          }
        />
      )}
    </View>
  );
}
