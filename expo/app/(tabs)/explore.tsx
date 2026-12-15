import { Link, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";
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
import { formatDistance, type Near, orderByDistance } from "@/lib/geo";
import { tick } from "@/lib/haptics";
import { READABLE_WIDTH } from "@/lib/layout";
import { PLACE_FILTERS, PLACE_SECTIONS, placeKind, placeMatches } from "@/lib/places";
import { symbolProps } from "@/lib/symbols";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";
import { useDebounced, useLoad } from "@/lib/use-load";
import { cn } from "@/lib/utils";

type Place = ListPlacesOutput["places"][number];
type Person = SearchPeopleOutput["people"][number];
type NearPlace = Near<Place>;

type Row =
  | { kind: "label"; key: string; title: string }
  | { kind: "section"; key: string; category: string; title: string; open: boolean }
  | { kind: "strip"; key: string; places: NearPlace[] }
  | { kind: "place"; key: string; near: NearPlace }
  | { kind: "person"; key: string; person: Person };

const CARD_WIDTH = 156;

function Distance({ km }: { km: number | undefined }) {
  if (km === undefined) return null;
  return (
    <Text variant="caption" style={{ fontVariant: ["tabular-nums"] }}>
      {formatDistance(km)}
    </Text>
  );
}

function PlaceRow({ near }: { near: NearPlace }) {
  const place = near.item;
  const kind = placeKind(place.category);
  return (
    <Link href={{ pathname: "/place/[id]", params: { id: place.id } }} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${place.name}, ${kind.label}${near.km === undefined ? "" : `, ${formatDistance(near.km)} away`}`}
        className="min-h-[72px] flex-row items-center gap-item px-margin py-stack active:bg-secondary"
      >
        <Thumb uri={place.imageUrl} width={56} radius={radius.control} sf={kind.sf} android={kind.android} />
        <View className="flex-1">
          <Text numberOfLines={1} className="font-strong">
            {place.name}
          </Text>
          <Text variant="caption" numberOfLines={1}>
            {place.address ?? kind.label}
          </Text>
        </View>
        <View className="items-end">
          {place.rating != null ? <Rating value={place.rating} /> : null}
          <Distance km={near.km} />
        </View>
      </Pressable>
    </Link>
  );
}

function PlaceCard({ near }: { near: NearPlace }) {
  const place = near.item;
  const kind = placeKind(place.category);
  return (
    <Link href={{ pathname: "/place/[id]", params: { id: place.id } }} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${place.name}, ${kind.label}${near.km === undefined ? "" : `, ${formatDistance(near.km)} away`}`}
        className="gap-stack active:opacity-80"
        style={{ width: CARD_WIDTH }}
      >
        <Thumb uri={place.imageUrl} width={CARD_WIDTH} height={104} radius={radius.card} sf={kind.sf} android={kind.android} />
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
  const { session } = useSession();
  const { location, ask, primer } = useLocationAsk();
  const [category, setCategory] = useState<string | undefined>(undefined);
  const [search, setSearch] = useState("");
  const [opened, setOpened] = useState<string | undefined>(undefined);
  const [messaging, setMessaging] = useState<string | undefined>(undefined);
  const q = useDebounced(search.trim());
  const searching = q.length > 0;
  const signedIn = session != null;
  const peopleReady = signedIn && q.length >= 2;

  const all = useLoad("places", () => listPlaces({}));
  // Names are also searched on the server, so a match is found even when it is outside the list loaded above.
  const named = useLoad(`places:${q}`, () => (searching ? listPlaces({ q }) : Promise.resolve({ places: [] })));
  const people = useLoad(`people:${peopleReady ? q : ""}`, () => (peopleReady ? searchPeople({ q }) : Promise.resolve({ people: [] })));

  const places = all.data?.places;
  const inCategory = useMemo(() => (places ?? []).filter((place) => !category || place.category === category), [places, category]);

  const found = useMemo(() => {
    if (!searching) return inCategory;
    const byId = new Map<string, Place>();
    for (const place of inCategory) if (placeMatches(place, q)) byId.set(place.id, place);
    for (const place of named.data?.places ?? []) if (!category || place.category === category) byId.set(place.id, place);
    return [...byId.values()];
  }, [searching, inCategory, named.data, q, category]);

  const rows = useMemo<Row[]>(() => {
    const near = orderByDistance(found, location.coords);
    if (searching) {
      const list: Row[] = [];
      const persons = peopleReady ? (people.data?.people ?? []) : [];
      if (persons.length) {
        list.push({ kind: "label", key: "label:people", title: "People" });
        for (const person of persons.slice(0, 5)) list.push({ kind: "person", key: `person:${person.userId}`, person });
      }
      if (near.length) {
        list.push({ kind: "label", key: "label:places", title: "Places" });
        for (const item of near) list.push({ kind: "place", key: `place:${item.item.id}`, near: item });
      }
      return list;
    }
    if (category) return near.map((item) => ({ kind: "place", key: `place:${item.item.id}`, near: item }));
    const list: Row[] = [];
    for (const section of PLACE_SECTIONS) {
      const inSection = near.filter((item) => item.item.category === section.category);
      if (!inSection.length) continue;
      const open = opened === section.category;
      list.push({ kind: "section", key: `section:${section.category}`, category: section.category, title: section.title, open });
      if (open) for (const item of inSection) list.push({ kind: "place", key: `place:${item.item.id}`, near: item });
      else list.push({ kind: "strip", key: `strip:${section.category}`, places: inSection });
    }
    return list;
  }, [found, location.coords, searching, peopleReady, people.data, category, opened]);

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

  const reload = () => {
    all.reload();
    if (searching) named.reload();
    if (peopleReady) people.reload();
  };

  const header = (
    <View className="gap-item pb-stack">
      <Text variant="title" className="px-margin" accessibilityRole="header">
        Explore
      </Text>
      <View className="px-margin">
        <Input
          value={search}
          onChangeText={setSearch}
          placeholder={signedIn ? "Search places and people" : "Search places"}
          accessibilityLabel={signedIn ? "Search places and people" : "Search places"}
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
      {!searching && places ? (
        <View className="gap-stack px-margin pt-stack">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open the map"
            onPress={() => router.push({ pathname: "/map", params: category ? { category } : {} })}
            className="overflow-hidden rounded-card bg-secondary active:opacity-90"
            style={{ height: 220, borderWidth: hairline, borderColor: colors.border }}
          >
            <PlacesMap places={inCategory} me={location.coords} interactive={false} />
            <View
              className="absolute right-item top-item h-[36px] w-[36px] items-center justify-center rounded-full bg-background"
              style={{ borderWidth: hairline, borderColor: colors.border }}
            >
              <SymbolView
                {...symbolProps("arrow.up.left.and.arrow.down.right", { android: "open_in_full" })}
                size={18}
                tintColor={colors.foreground}
              />
            </View>
          </Pressable>
          {location.status === "off" || location.status === "denied" ? (
            <Pressable accessibilityRole="button" onPress={ask} className="min-h-[44px] flex-row items-center gap-stack active:opacity-70">
              <SymbolView {...symbolProps("location.fill", { android: "near_me" })} size={18} tintColor={colors.primary} />
              <Text className="flex-1 font-strong text-[15px] leading-[20px]">
                {location.status === "denied" ? "Location is off for PetKeep" : "Show what's closest to me"}
              </Text>
            </Pressable>
          ) : null}
          <Link href="/find-my-pet" asChild>
            <Pressable accessibilityRole="link" accessibilityLabel="Find My Pet, tracking and safe zones" className="min-h-[56px] flex-row items-center gap-item active:opacity-70">
              <Thumb uri={null} width={44} radius={radius.control} sf="pawprint.fill" android="pets" />
              <View className="flex-1">
                <Text className="font-strong">Find My Pet</Text>
                <Text variant="caption">Tracking and safe zones</Text>
              </View>
              <SymbolView {...symbolProps("chevron.right")} size={16} tintColor={colors.mutedForeground} />
            </Pressable>
          </Link>
        </View>
      ) : null}
    </View>
  );

  const waiting = searching ? named.loading || (peopleReady && people.loading) : false;
  const empty = all.problem ? (
    <LoadProblemView what="Places" problem={all.problem} onRetry={reload} />
  ) : !places || waiting ? (
    <SkeletonRows />
  ) : (
    <View className="items-center gap-stack px-margin pt-pause">
      <Text variant="subtitle" className="text-center">
        {searching ? `Nothing found for "${q}"` : "No places found"}
      </Text>
      <Text variant="caption" className="text-center text-[15px] leading-[20px]">
        {searching ? (category ? "Try another name, or look under All." : "Try another name.") : "Nothing is listed here yet."}
      </Text>
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <FlatList
        data={all.problem ? [] : rows}
        keyExtractor={(row) => row.key}
        renderItem={({ item }) => {
          if (item.kind === "place") return <PlaceRow near={item.near} />;
          if (item.kind === "label") {
            return (
              <Text variant="subtitle" accessibilityRole="header" className="px-margin pb-stack pt-inset">
                {item.title}
              </Text>
            );
          }
          if (item.kind === "section") {
            return (
              <View className="flex-row items-center px-margin pt-inset">
                <Text variant="subtitle" accessibilityRole="header" className="flex-1 text-[20px] leading-[26px]">
                  {item.title}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={item.open ? `Show fewer ${item.title}` : `See all ${item.title}`}
                  onPress={() => setOpened(item.open ? undefined : item.category)}
                  className="min-h-[44px] justify-center pl-inset active:opacity-70"
                >
                  <Text className="font-strong text-[15px] leading-[20px] text-primary">{item.open ? "Show less" : "See all"}</Text>
                </Pressable>
              </View>
            );
          }
          if (item.kind === "strip") {
            return (
              <FlatList
                horizontal
                data={item.places}
                keyExtractor={(near) => near.item.id}
                renderItem={({ item: near }) => <PlaceCard near={near} />}
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingHorizontal: space.margin, gap: space.item, paddingBottom: space.stack }}
              />
            );
          }
          const person = item.person;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Message ${person.name}`}
              onPress={() => void message(person)}
              className="min-h-[64px] flex-row items-center gap-item px-margin py-stack active:bg-secondary"
              style={{ opacity: messaging && messaging !== person.userId ? 0.5 : 1 }}
            >
              <Avatar name={person.name} uri={person.avatarUrl} size={44} />
              <View className="flex-1">
                <Text numberOfLines={1} className="font-strong">
                  {person.name}
                </Text>
                {person.username ? <Text variant="caption">@{person.username}</Text> : null}
              </View>
              <Text className="font-strong text-[15px] leading-[20px] text-primary">Message</Text>
            </Pressable>
          );
        }}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        refreshing={all.loading && places !== undefined}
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
      {primer}
    </KeyboardAvoidingView>
  );
}
