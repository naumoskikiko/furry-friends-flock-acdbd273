import { useLocalSearchParams, useRouter } from "expo-router";
import type { AndroidSymbol, SFSymbol } from "expo-symbols";
import { SymbolView } from "expo-symbols";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { IconButton } from "@/components/IconButton";
import { LoadProblemView } from "@/components/LoadStates";
import { useLocationAsk } from "@/components/LocationAsk";
import { PlacesMap } from "@/components/PlacesMap";
import { Rating } from "@/components/Rating";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Thumb } from "@/components/Thumb";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { listPlaces } from "@/lib/api.gen";
import { formatDistance } from "@/lib/geo";
import { tick } from "@/lib/haptics";
import { orderPlaces, placeKind, placeMatches } from "@/lib/places";
import type { PlacesMapHandle } from "@/lib/places-map";
import { symbolProps } from "@/lib/symbols";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

function MapButton({ label, sf, android, busy, onPress }: { label: string; sf: SFSymbol; android: AndroidSymbol; busy?: boolean; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="min-h-[44px] min-w-[44px] items-center justify-center rounded-control bg-background active:bg-secondary"
      style={{ borderWidth: hairline, borderColor: colors.border }}
    >
      {busy ? <ActivityIndicator color={colors.primary} /> : <SymbolView {...symbolProps(sf, { android })} size={20} tintColor={colors.foreground} />}
    </Pressable>
  );
}

export default function MapScreen() {
  const { category, q } = useLocalSearchParams<{ category?: string; q?: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { height } = useWindowDimensions();
  const { location, ask, primer } = useLocationAsk();
  const map = useRef<PlacesMapHandle>(null);
  const [search, setSearch] = useState(q ?? "");
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  const [following, setFollowing] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const { data, problem, reload } = useLoad("map", () => listPlaces({}));

  // The filter chosen in Explore narrows the pins only; the list under the map covers every kind, as on the website.
  const found = useMemo(() => (data?.places ?? []).filter((place) => placeMatches(place, search)), [data, search]);
  const shown = useMemo(() => found.filter((place) => !category || place.category === category), [found, category]);
  const near = useMemo(() => orderPlaces(found, location.coords), [found, location.coords]);
  const selected = near.find((entry) => entry.item.id === selectedId);
  const selectedKind = selected ? placeKind(selected.item.category) : undefined;

  const lat = location.coords?.latitude;
  const lng = location.coords?.longitude;
  useEffect(() => {
    if (following && lat != null && lng != null) map.current?.flyTo({ latitude: lat, longitude: lng }, 16);
  }, [following, lat, lng]);

  const locate = () => {
    tick();
    if (location.status !== "on") ask();
    setFollowing(true);
    if (location.coords) map.current?.flyTo(location.coords, 16);
  };

  const show = (id: string) => {
    const entry = near.find((candidate) => candidate.item.id === id);
    if (!entry) return;
    setFollowing(false);
    setSelectedId(id);
    map.current?.flyTo(entry.item, 16);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScreenHeader title={category ? `${placeKind(category).label} map` : "Map"} />
      <View className="px-margin py-stack">
        <Input
          value={search}
          onChangeText={setSearch}
          placeholder="Search on the map"
          accessibilityLabel="Search on the map"
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="none"
          clearButtonMode="while-editing"
          className="font-body text-[17px]"
        />
      </View>
      {problem && !data ? (
        <LoadProblemView what="The map's places" problem={problem} onRetry={reload} />
      ) : (
        <>
          <View className="flex-1 bg-secondary">
            <PlacesMap
              ref={map}
              places={shown}
              selectedId={selected ? selectedId : undefined}
              me={location.coords}
              fit={false}
              interactive
              onPick={(id) => {
                tick();
                setSelectedId(id);
              }}
              onMoved={() => setFollowing(false)}
              onClear={() => setSelectedId(undefined)}
            />
            <View className="absolute right-item top-item gap-stack">
              <MapButton label="Zoom in" sf="plus" android="add" onPress={() => map.current?.zoomBy(1)} />
              <MapButton label="Zoom out" sf="minus" android="remove" onPress={() => map.current?.zoomBy(-1)} />
              <MapButton label="Go to my location" sf="location.fill" android="my_location" busy={location.finding} onPress={locate} />
            </View>
            {following && location.coords ? (
              <View className="absolute left-item top-item min-h-[32px] flex-row items-center gap-inline rounded-full bg-primary px-item">
                <SymbolView {...symbolProps("location.fill", { android: "my_location" })} size={14} tintColor={colors.primaryForeground} />
                <Text className="font-strong text-[13px] leading-[18px] text-primary-foreground">Following your location</Text>
              </View>
            ) : null}
            {selected && selectedKind ? (
              <View
                className="absolute bottom-item left-item right-item flex-row items-center rounded-card bg-background pr-inline"
                style={{ borderWidth: hairline, borderColor: colors.border }}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Details for ${selected.item.name}`}
                  onPress={() => router.push({ pathname: "/place/[id]", params: { id: selected.item.id } })}
                  className="min-h-[80px] flex-1 flex-row items-center gap-item p-item active:opacity-70"
                >
                  <Thumb uri={selected.item.imageUrl} width={56} radius={radius.control} sf={selectedKind.sf} android={selectedKind.android} />
                  <View className="flex-1">
                    <Text numberOfLines={1} className="font-strong">
                      {selected.item.name}
                    </Text>
                    <Text variant="caption" numberOfLines={1}>
                      {selected.km === undefined ? selectedKind.label : `${selectedKind.label}, ${formatDistance(selected.km)} away`}
                    </Text>
                    {selected.item.rating != null ? <Rating value={selected.item.rating} /> : null}
                  </View>
                  <Text className="font-strong text-[15px] leading-[20px] text-primary">Details</Text>
                </Pressable>
                <IconButton label="Close" sf="xmark" android="close" onPress={() => setSelectedId(undefined)} />
              </View>
            ) : null}
          </View>
          <View style={{ paddingBottom: insets.bottom, backgroundColor: colors.background }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={expanded ? "Show fewer places" : "Show more places"}
              accessibilityState={{ expanded }}
              onPress={() => setExpanded((value) => !value)}
              className="min-h-[48px] flex-row items-center px-margin active:opacity-70"
            >
              <Text variant="subtitle" className="flex-1">
                Nearby Places
              </Text>
              <SymbolView {...symbolProps(expanded ? "chevron.down" : "chevron.up")} size={18} tintColor={colors.mutedForeground} />
            </Pressable>
            <FlatList
              data={near}
              keyExtractor={(entry) => entry.item.id}
              keyboardShouldPersistTaps="handled"
              style={{ maxHeight: expanded ? Math.round(height * 0.42) : 128 }}
              contentContainerStyle={{ paddingBottom: space.stack }}
              ListEmptyComponent={
                data ? (
                  <Text variant="caption" className="px-margin py-item text-center text-[15px] leading-[20px]">
                    No nearby places found
                  </Text>
                ) : undefined
              }
              renderItem={({ item }) => {
                const kind = placeKind(item.item.category);
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Show ${item.item.name} on the map`}
                    onPress={() => show(item.item.id)}
                    className="min-h-[56px] flex-row items-center gap-item px-margin active:bg-secondary"
                  >
                    <Thumb uri={null} width={40} radius={radius.control} sf={kind.sf} android={kind.android} />
                    <View className="flex-1">
                      <Text numberOfLines={1} className="font-strong text-[15px] leading-[20px]">
                        {item.item.name}
                      </Text>
                      <Text variant="caption">{kind.label}</Text>
                    </View>
                    {item.item.rating != null ? <Rating value={item.item.rating} /> : null}
                    {item.km !== undefined ? (
                      <Text variant="caption" style={{ fontVariant: ["tabular-nums"] }}>
                        {formatDistance(item.km)}
                      </Text>
                    ) : null}
                  </Pressable>
                );
              }}
            />
          </View>
        </>
      )}
      {primer}
    </KeyboardAvoidingView>
  );
}
