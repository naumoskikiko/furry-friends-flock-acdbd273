import { Image } from "expo-image";
import * as Linking from "expo-linking";
import { useLocalSearchParams } from "expo-router";
import type { AndroidSymbol, SFSymbol } from "expo-symbols";
import { SymbolView } from "expo-symbols";
import { Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadProblemView, SkeletonRows } from "@/components/LoadStates";
import { Rating } from "@/components/Rating";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { getPlace } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { placeKind } from "@/lib/places";
import { symbolProps } from "@/lib/symbols";
import { hairline, space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

function directionsUrl(name: string, latitude: number, longitude: number): string {
  const label = encodeURIComponent(name);
  if (Platform.OS === "ios") return `http://maps.apple.com/?ll=${latitude},${longitude}&q=${label}`;
  if (Platform.OS === "android") return `geo:${latitude},${longitude}?q=${latitude},${longitude}(${label})`;
  return `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
}

function webAddress(website: string): string {
  return /^https?:\/\//i.test(website) ? website : `https://${website}`;
}

function Fact({ sf, android, text, action, onPress }: { sf: SFSymbol; android: AndroidSymbol; text: string; action?: string; onPress?: () => void }) {
  const colors = useThemeColors();
  const body = (
    <>
      <SymbolView {...symbolProps(sf, { android })} size={20} tintColor={colors.mutedForeground} />
      <Text className="flex-1 text-[15px] leading-[21px]">{text}</Text>
      {action ? <Text className="font-strong text-[15px] leading-[21px]">{action}</Text> : null}
    </>
  );
  if (!onPress) return <View className="min-h-[48px] flex-row items-center gap-item px-margin">{body}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${action}: ${text}`} onPress={onPress} className="min-h-[48px] flex-row items-center gap-item px-margin active:bg-secondary">
      {body}
    </Pressable>
  );
}

export default function PlaceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { data: place, problem, reload } = useLoad(id, () => getPlace({ id }));
  const kind = place ? placeKind(place.category) : undefined;

  const open = (url: string, what: string) => {
    Linking.openURL(url).catch(() => toast.show({ message: `${what} couldn't be opened on this phone` }));
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader title={kind?.label ?? "Place"} />
      {place && kind ? (
        <>
          <ScrollView
            contentInsetAdjustmentBehavior="automatic"
            contentContainerStyle={{ ...readable, paddingBottom: space.group }}
          >
            {place.imageUrl ? (
              <Image
                source={{ uri: place.imageUrl }}
                contentFit="cover"
                transition={200}
                accessibilityLabel={`Photo of ${place.name}`}
                style={{ width: "100%", aspectRatio: 4 / 3, borderBottomWidth: hairline, borderColor: colors.border }}
              />
            ) : null}
            <View className="gap-stack px-margin pt-inset">
              <Text variant="title" accessibilityRole="header">
                {place.name}
              </Text>
              <Text variant="caption" className="text-[15px] leading-[20px]">
                {kind.label}
              </Text>
              {place.rating != null ? <Rating value={place.rating} /> : null}
              {place.description ? (
                <View className="gap-inline pt-stack">
                  <Text className="font-strong text-[15px] leading-[21px]">About</Text>
                  <Text className="text-[15px] leading-[21px]">{place.description}</Text>
                </View>
              ) : null}
            </View>
            <View className="pt-inset">
              {place.address ? <Fact sf="mappin.and.ellipse" android="location_on" text={place.address} /> : null}
              {place.openingHours ? <Fact sf="clock" android="schedule" text={place.openingHours} /> : null}
              {place.phone ? (
                <Fact sf="phone" android="call" text={place.phone} action="Call" onPress={() => open(`tel:${place.phone?.replace(/[^\d+]/g, "")}`, "The phone")} />
              ) : null}
              {place.website ? (
                <Fact sf="globe" android="public" text={place.website} action="Open" onPress={() => open(webAddress(place.website ?? ""), "The website")} />
              ) : null}
            </View>
          </ScrollView>
          <View className="px-margin pt-item" style={{ paddingBottom: insets.bottom + space.item, backgroundColor: colors.background }}>
            <Button className="min-h-[52px]" onPress={() => open(directionsUrl(place.name, place.latitude, place.longitude), "Maps")}>
              Directions
            </Button>
          </View>
        </>
      ) : problem ? (
        <LoadProblemView what="This place" problem={problem} onRetry={reload} />
      ) : (
        <SkeletonRows count={3} />
      )}
    </View>
  );
}
