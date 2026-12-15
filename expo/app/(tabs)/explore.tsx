import { Link } from "expo-router";
import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { LoadProblemView, SkeletonRows } from "@/components/LoadStates";
import { Rating } from "@/components/Rating";
import { Thumb } from "@/components/Thumb";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { listPlaces, type ListPlacesOutput } from "@/lib/api.gen";
import { tick } from "@/lib/haptics";
import { READABLE_WIDTH } from "@/lib/layout";
import { PLACE_FILTERS, placeKind } from "@/lib/places";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";
import { useDebounced, useLoad } from "@/lib/use-load";
import { cn } from "@/lib/utils";

type Place = ListPlacesOutput["places"][number];

function PlaceRow({ place }: { place: Place }) {
  const kind = placeKind(place.category);
  return (
    <Link href={{ pathname: "/place/[id]", params: { id: place.id } }} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${place.name}, ${kind.label}`}
        className="min-h-[72px] flex-row items-center gap-item px-margin py-stack active:bg-secondary"
      >
        <Thumb uri={place.imageUrl} width={56} radius={radius.control} sf={kind.sf} android={kind.android} />
        <View className="flex-1">
          <Text className="font-strong">{place.name}</Text>
          <Text variant="caption">{place.address ?? kind.label}</Text>
        </View>
        {place.rating != null ? <Rating value={place.rating} /> : null}
      </Pressable>
    </Link>
  );
}

export default function ExploreScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const [category, setCategory] = useState<string | undefined>(undefined);
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim());
  const { data, loading, problem, reload } = useLoad(`${category ?? ""}|${q}`, () =>
    listPlaces({ ...(category ? { category } : {}), ...(q ? { q } : {}) }),
  );
  const places = data?.places;

  const header = (
    <View className="gap-item pb-stack">
      <Text variant="title" className="px-margin" accessibilityRole="header">
        Explore
      </Text>
      <View className="px-margin">
        <Input
          value={search}
          onChangeText={setSearch}
          placeholder="Search places"
          accessibilityLabel="Search places"
          returnKeyType="search"
          autoCorrect={false}
          clearButtonMode="while-editing"
          className="font-body text-[17px]"
        />
      </View>
      <FlatList
        horizontal
        data={PLACE_FILTERS}
        keyExtractor={(filter) => filter.label}
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: space.margin, gap: space.stack }}
        renderItem={({ item }) => {
          const selected = item.value === category;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => {
                setCategory(item.value);
                tick();
              }}
              className={cn("min-h-[44px] items-center justify-center rounded-full px-4 active:opacity-80", selected ? "bg-foreground" : "bg-secondary")}
            >
              <Text className={cn("font-strong text-[15px] leading-[20px]", selected ? "text-background" : "text-foreground")}>{item.label}</Text>
            </Pressable>
          );
        }}
      />
    </View>
  );

  const empty = problem ? (
    <LoadProblemView what="Places" problem={problem} onRetry={reload} />
  ) : places ? (
    <View className="items-center gap-stack px-margin pt-pause">
      <Text variant="subtitle" className="text-center">
        No places found
      </Text>
      <Text variant="caption" className="text-center text-[15px] leading-[20px]">
        {q ? "Try another name, or look under All." : "Nothing is listed here yet."}
      </Text>
    </View>
  ) : (
    <SkeletonRows />
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        data={problem ? [] : (places ?? [])}
        keyExtractor={(place) => place.id}
        renderItem={({ item }) => <PlaceRow place={item} />}
        ItemSeparatorComponent={() => <View style={{ height: hairline, marginLeft: space.margin + 56 + space.item, backgroundColor: colors.border }} />}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        refreshing={loading && places !== undefined}
        onRefresh={reload}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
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
    </KeyboardAvoidingView>
  );
}
