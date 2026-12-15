import { Link, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/Avatar";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { LoadProblemView, SkeletonRows } from "@/components/LoadStates";
import { useLocationAsk } from "@/components/LocationAsk";
import { PlacesMap } from "@/components/PlacesMap";
import { Rating } from "@/components/Rating";
import { Thumb } from "@/components/Thumb";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { useSession } from "@/lib/account";
import { listPlaces, type ListPlacesOutput, searchPeople, type SearchPeopleOutput, startConversation } from "@/lib/api.gen";
import { formatDistance, type Near } from "@/lib/geo";
import { tick } from "@/lib/haptics";
import { READABLE_WIDTH } from "@/lib/layout";
import { orderPlaces, PLACE_FILTERS, PLACE_SECTIONS, placeKind, placeMatches } from "@/lib/places";
import { symbolProps } from "@/lib/symbols";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";
import { useDebounced, useLoad } from "@/lib/use-load";
import { cn } from "@/lib/utils";

type Place = ListPlacesOutput["places"][number];
type Person = SearchPeopleOutput["people"][number];
type NearPlace = Near<Place>;

type Row =
  | { kind: "section"; key: string; category: string; title: string; open: boolean }
  | { kind: "strip"; key: string; places: NearPlace[] }
  | { kind: "grid"; key: string; places: NearPlace[] };

type Result = { kind: "person"; key: string; person: Person } | { kind: "place"; key: string; place: Place };

const CARD_WIDTH = 160;
// As many results as the website lists under the search field before "See More".
const MAX_RESULTS = 8;
const MORE: { tab: "users" | "places" | "posts"; label: string }[] = [
  { tab: "users", label: "See More Users" },
  { tab: "places", label: "See More Places" },
  { tab: "posts", label: "See More Posts" },
];

function Distance({ km }: { km: number | undefined }) {
  if (km === undefined) return null;
  return (
    <Text variant="caption" style={{ fontVariant: ["tabular-nums"] }}>
      {formatDistance(km)}
    </Text>
  );
}

function PlaceCard({ near, width }: { near: NearPlace; width: number }) {
  const place = near.item;
  const kind = placeKind(place.category);
  return (
    <Link href={{ pathname: "/place/[id]", params: { id: place.id } }} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${place.name}, ${kind.label}${near.km === undefined ? "" : `, ${formatDistance(near.km)} away`}`}
        className="gap-stack active:opacity-80"
        style={{ width }}
      >
        <Thumb uri={place.imageUrl} width={width} height={104} radius={radius.card} sf={kind.sf} android={kind.android} />
        <View>
          <Text numberOfLines={1} className="font-strong text-[15px] leading-[20px]">
            {place.name}
          </Text>
          <View className="min-h-[20px] flex-row items-center gap-stack">
            {place.rating != null ? <Rating value={place.rating} /> : null}
            <Distance km={near.km} />
          </View>
        </View>
      </Pressable>
    </Link>
  );
}

export default function ExploreScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const router = useRouter();
  const toast = useToast();
  const window = useWindowDimensions();
  const { session } = useSession();
  const { location, ask, primer } = useLocationAsk();
  const [category, setCategory] = useState<string | undefined>(undefined);
  const [search, setSearch] = useState("");
  const [opened, setOpened] = useState<string | undefined>(undefined);
  const [messaging, setMessaging] = useState<string | undefined>(undefined);
  const typed = search.trim();
  const searching = typed.length > 0;
  // People are looked up by name or by @username, a moment after the typing stops.
  const q = useDebounced(typed.replace(/^@/, ""));
  const signedIn = session != null;
  const peopleReady = signedIn && searching && q.length >= 2;

  const all = useLoad("places", () => listPlaces({}));
  const people = useLoad(`people:${peopleReady ? q : ""}`, () => (peopleReady ? searchPeople({ q }) : Promise.resolve({ people: [] })));

  const places = all.data?.places;
  // The filter and the typed text narrow the map's pins; the sections below always list everything.
  const pins = useMemo(
    () => (places ?? []).filter((place) => (!category || place.category === category) && placeMatches(place, typed.replace(/^@/, ""))),
    [places, category, typed],
  );
  const listed = useMemo(() => orderPlaces(places ?? [], location.coords), [places, location.coords]);

  const results = useMemo<Result[]>(() => {
    if (!searching) return [];
    const text = typed.replace(/^@/, "");
    const persons = peopleReady ? (people.data?.people ?? []) : [];
    return [
      ...persons.map((person): Result => ({ kind: "person", key: `person:${person.userId}`, person })),
      ...listed.filter((near) => placeMatches(near.item, text)).map((near): Result => ({ kind: "place", key: `place:${near.item.id}`, place: near.item })),
    ].slice(0, MAX_RESULTS);
  }, [searching, typed, peopleReady, people.data, listed]);

  const rows = useMemo<Row[]>(() => {
    const list: Row[] = [];
    for (const section of PLACE_SECTIONS) {
      const inSection = listed.filter((item) => item.item.category === section.category);
      if (!inSection.length) continue;
      const open = opened === section.category;
      list.push({ kind: "section", key: `section:${section.category}`, category: section.category, title: section.title, open });
      list.push(open ? { kind: "grid", key: `grid:${section.category}`, places: inSection } : { kind: "strip", key: `strip:${section.category}`, places: inSection });
    }
    return list;
  }, [listed, opened]);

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

  const seeMore = (tab: "users" | "places" | "posts") => router.push({ pathname: "/search", params: { q: typed, tab } });

  // Pulling down starts Explore over, as on the website: the search and the filter are cleared too.
  const refresh = () => {
    setSearch("");
    setCategory(undefined);
    setOpened(undefined);
    all.reload();
  };

  const column = Math.min(window.width, READABLE_WIDTH);
  const gridCard = Math.floor((column - space.margin * 2 - space.item) / 2);
  const mapHeight = Math.round(window.height * 0.45);
  const hint = signedIn ? "Search places, users, @username..." : "Search places";

  const header = (
    <View className="gap-item pb-stack">
      <Text variant="title" className="px-margin" accessibilityRole="header">
        Explore
      </Text>
      <View className="px-margin">
        <Input
          value={search}
          onChangeText={setSearch}
          onSubmitEditing={() => {
            if (searching) seeMore("users");
          }}
          placeholder={hint}
          accessibilityLabel={hint}
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="none"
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
      {searching ? (
        <View className="mx-margin overflow-hidden rounded-card bg-card" style={{ borderWidth: hairline, borderColor: colors.border }}>
          {results.map((result) => {
            if (result.kind === "person") {
              const person = result.person;
              return (
                <Pressable
                  key={result.key}
                  accessibilityRole="button"
                  accessibilityLabel={`Message ${person.name}`}
                  onPress={() => void message(person)}
                  className="min-h-[60px] flex-row items-center gap-item px-item py-stack active:bg-secondary"
                  style={{ opacity: messaging && messaging !== person.userId ? 0.5 : 1 }}
                >
                  <Avatar name={person.name} uri={person.avatarUrl} size={40} />
                  <View className="flex-1">
                    <Text numberOfLines={1} className="font-strong text-[15px] leading-[20px]">
                      {person.name}
                    </Text>
                    <Text variant="caption" numberOfLines={1}>
                      {person.username ? `@${person.username}` : "User"}
                    </Text>
                  </View>
                  <Text className="font-strong text-[15px] leading-[20px] text-primary">Message</Text>
                </Pressable>
              );
            }
            const place = result.place;
            const kind = placeKind(place.category);
            return (
              <Link key={result.key} href={{ pathname: "/place/[id]", params: { id: place.id } }} asChild>
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel={`${place.name}, ${kind.label}`}
                  className="min-h-[60px] flex-row items-center gap-item px-item py-stack active:bg-secondary"
                >
                  <Thumb uri={null} width={40} radius={20} sf={kind.sf} android={kind.android} />
                  <View className="flex-1">
                    <Text numberOfLines={1} className="font-strong text-[15px] leading-[20px]">
                      {place.name}
                    </Text>
                    <Text variant="caption" numberOfLines={1}>
                      {kind.label}
                    </Text>
                  </View>
                  <SymbolView {...symbolProps("mappin.and.ellipse", { android: "location_on" })} size={18} tintColor={colors.mutedForeground} />
                </Pressable>
              </Link>
            );
          })}
          <View className="flex-row" style={results.length ? { borderTopWidth: hairline, borderColor: colors.border } : undefined}>
            {MORE.map((more, index) => (
              <Pressable
                key={more.tab}
                accessibilityRole="button"
                onPress={() => seeMore(more.tab)}
                className="min-h-[44px] flex-1 items-center justify-center px-inline active:bg-secondary"
                style={index ? { borderLeftWidth: hairline, borderColor: colors.border } : undefined}
              >
                <Text numberOfLines={1} className="font-strong text-[13px] leading-[18px] text-primary">
                  {more.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
      <View className="gap-stack px-margin">
        <Link href="/find-my-pet" asChild>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Find My Pet, GPS tracking and safe zones"
            className="min-h-[64px] flex-row items-center gap-item rounded-card bg-card px-item active:opacity-70"
            style={{ borderWidth: hairline, borderColor: colors.border }}
          >
            <Thumb uri={null} width={40} radius={radius.control} sf="pawprint.fill" android="pets" />
            <View className="flex-1">
              <Text className="font-strong">Find My Pet</Text>
              <Text variant="caption">GPS tracking & safe zones</Text>
            </View>
            <SymbolView {...symbolProps("chevron.right")} size={16} tintColor={colors.mutedForeground} />
          </Pressable>
        </Link>
        <View className="overflow-hidden rounded-card bg-secondary" style={{ height: mapHeight, borderWidth: hairline, borderColor: colors.border }}>
          {places ? (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open the map"
                onPress={() => router.push({ pathname: "/map", params: { ...(category ? { category } : {}), ...(searching ? { q: typed } : {}) } })}
                className="flex-1 active:opacity-90"
              >
                <PlacesMap places={pins} me={location.coords} fit={false} interactive={false} />
              </Pressable>
              <View className="absolute right-item top-item" pointerEvents="none">
                <View
                  className="h-[36px] w-[36px] items-center justify-center rounded-control bg-background"
                  style={{ borderWidth: hairline, borderColor: colors.border }}
                >
                  <SymbolView {...symbolProps("arrow.up.left.and.arrow.down.right", { android: "open_in_full" })} size={18} tintColor={colors.foreground} />
                </View>
              </View>
            </>
          ) : null}
        </View>
        {location.status === "off" || location.status === "denied" ? (
          <Pressable accessibilityRole="button" onPress={ask} className="min-h-[44px] flex-row items-center gap-stack active:opacity-70">
            <SymbolView {...symbolProps("location.fill", { android: "near_me" })} size={18} tintColor={colors.primary} />
            <Text className="flex-1 font-strong text-[15px] leading-[20px]">
              {location.status === "denied" ? "Location is off for PetKeep" : "Show what's closest to me"}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );

  const empty = all.problem ? (
    <LoadProblemView what="Places" problem={all.problem} onRetry={all.reload} />
  ) : !places ? (
    <SkeletonRows />
  ) : (
    <Text variant="caption" className="px-margin pt-inset text-center text-[15px] leading-[20px]">
      No places are listed here yet.
    </Text>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        data={all.problem ? [] : rows}
        keyExtractor={(row) => row.key}
        renderItem={({ item }) => {
          if (item.kind === "section") {
            return (
              <View className="flex-row items-center px-margin pt-inset">
                <Text variant="subtitle" accessibilityRole="header" className="flex-1 text-[18px] leading-[24px]">
                  {item.title}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={item.open ? `Show less of ${item.title}` : `See all ${item.title}`}
                  onPress={() => setOpened(item.open ? undefined : item.category)}
                  className="min-h-[44px] flex-row items-center gap-inline pl-inset active:opacity-70"
                >
                  <Text className="font-strong text-[15px] leading-[20px] text-primary">{item.open ? "Show less" : "See all"}</Text>
                  <SymbolView {...symbolProps(item.open ? "chevron.down" : "chevron.right")} size={12} tintColor={colors.primary} />
                </Pressable>
              </View>
            );
          }
          if (item.kind === "grid") {
            return (
              <View className="flex-row flex-wrap gap-item px-margin pb-stack">
                {item.places.map((near) => (
                  <PlaceCard key={near.item.id} near={near} width={gridCard} />
                ))}
              </View>
            );
          }
          return (
            <FlatList
              horizontal
              data={item.places}
              keyExtractor={(near) => near.item.id}
              renderItem={({ item: near }) => <PlaceCard near={near} width={CARD_WIDTH} />}
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingHorizontal: space.margin, gap: space.item, paddingBottom: space.stack }}
            />
          );
        }}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        refreshing={all.loading && places !== undefined}
        onRefresh={refresh}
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
      {primer}
    </KeyboardAvoidingView>
  );
}
