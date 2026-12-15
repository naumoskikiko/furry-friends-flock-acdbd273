import { Image } from "expo-image";
import { Link } from "expo-router";
import { FlatList, Platform, Pressable, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/Avatar";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { PetTag } from "@/components/PetTag";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { getPet, ME, petsOf, postsBy, type Person, type Pet, type Post } from "@/lib/feed-data";
import { tick } from "@/lib/haptics";
import { READABLE_WIDTH } from "@/lib/layout";
import { setFollowing, useSocial } from "@/lib/social";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";

const GRID_GAP = 2;
const COLUMNS = 3;
const PET_PHOTO = 132;

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View className="items-center" accessibilityLabel={`${value} ${label}`}>
      <Text className="font-heavy text-[22px] leading-[28px]" style={{ fontVariant: ["tabular-nums"] }}>
        {value}
      </Text>
      <Text variant="caption">{label}</Text>
    </View>
  );
}

function PetCard({ pet }: { pet: Pet }) {
  const colors = useThemeColors();
  return (
    <View style={{ width: PET_PHOTO }} className="gap-stack">
      <Image
        source={pet.photo}
        contentFit="cover"
        transition={200}
        style={{ width: PET_PHOTO, height: PET_PHOTO, borderRadius: radius.card, borderWidth: hairline, borderColor: colors.border }}
      />
      <View>
        <PetTag name={pet.name} />
        <Text variant="caption">{pet.breed}</Text>
      </View>
    </View>
  );
}

/** A person's page: who they are, their pets, then their photos. `inTab` is the person's own page in the tab bar. */
export function ProfileView({ person, inTab = false }: { person: Person; inTab?: boolean }) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const { width } = useWindowDimensions();
  const { following } = useSocial();
  const isMe = person.id === ME;
  const isFollowing = following.includes(person.id);
  const pets = petsOf(person.id);
  const posts = postsBy(person.id);
  const column = Math.min(width, READABLE_WIDTH);
  const tile = (column - GRID_GAP * (COLUMNS - 1)) / COLUMNS;

  const header = (
    <View className="pb-item">
      <View className="items-center gap-stack px-margin">
        <Avatar name={person.fullName} size={96} />
        <View className="items-center">
          <Text variant="title" className="text-center">
            {person.fullName}
          </Text>
          <Text variant="caption" className="text-[15px] leading-[20px]">
            @{person.username}
          </Text>
        </View>
        <Text className="text-center text-[15px] leading-[21px]">{person.bio}</Text>
      </View>

      <View className="mt-group flex-row justify-around px-margin">
        <Stat value={posts.length} label={posts.length === 1 ? "Post" : "Posts"} />
        <Stat value={isMe ? person.followers : person.followers + (isFollowing ? 1 : 0)} label="Followers" />
        <Stat value={isMe ? following.length : person.following} label="Following" />
      </View>

      {isMe ? undefined : (
        <View className="mt-group px-margin">
          <Button
            variant={isFollowing ? "tinted" : "default"}
            className="min-h-[52px]"
            accessibilityState={{ selected: isFollowing }}
            onPress={() => {
              setFollowing(person.id, !isFollowing);
              tick();
            }}
          >
            {isFollowing ? "Following" : "Follow"}
          </Button>
        </View>
      )}

      {pets.length > 0 ? (
        <View className="mt-group gap-item">
          <Text variant="subtitle" className="px-margin" accessibilityRole="header">
            Pets
          </Text>
          <FlatList
            horizontal
            data={pets}
            keyExtractor={(pet) => pet.id}
            renderItem={({ item }) => <PetCard pet={item} />}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: space.margin, gap: space.item }}
          />
        </View>
      ) : undefined}

      {posts.length > 0 ? (
        <Text variant="subtitle" className="mt-group px-margin" accessibilityRole="header">
          Photos
        </Text>
      ) : undefined}
    </View>
  );

  const renderTile = ({ item }: { item: Post }) => {
    const pet = getPet(item.petId);
    return (
      <Link href={{ pathname: "/post/[id]", params: { id: item.id } }} asChild>
        <Pressable accessibilityRole="link" accessibilityLabel={pet ? `Photo of ${pet.name}` : "Photo"} className="active:opacity-80">
          <Image source={item.photo} contentFit="cover" transition={200} style={{ width: tile, height: tile }} />
        </Pressable>
      </Link>
    );
  };

  return (
    <FlatList
      data={posts}
      key={COLUMNS}
      numColumns={COLUMNS}
      keyExtractor={(post) => post.id}
      renderItem={renderTile}
      ListHeaderComponent={header}
      ListEmptyComponent={
        <Text variant="caption" className="px-margin text-center text-[15px] leading-[20px]">
          {isMe ? "Your photos will show here." : `${person.fullName.split(" ")[0]} hasn't shared a photo yet.`}
        </Text>
      }
      ListFooterComponent={
        isMe ? (
          <Text variant="caption" className="px-margin pt-group text-center">
            Example profile
          </Text>
        ) : undefined
      }
      columnWrapperStyle={{ gap: GRID_GAP }}
      ItemSeparatorComponent={() => <View style={{ height: GRID_GAP }} />}
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{
        width: "100%",
        maxWidth: READABLE_WIDTH,
        alignSelf: "center",
        paddingTop: inTab ? (Platform.OS === "ios" ? space.inset : insets.top + space.inset) : space.inset,
        paddingBottom: (inTab ? clearance : insets.bottom) + space.group,
      }}
    />
  );
}
