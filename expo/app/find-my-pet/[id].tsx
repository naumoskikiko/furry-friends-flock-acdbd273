import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Linking, Platform, Pressable, RefreshControl, ScrollView, Switch, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ActionSheet } from "@/components/ActionSheet";
import { IconButton } from "@/components/IconButton";
import { LoadProblemView, SkeletonRows } from "@/components/LoadStates";
import { PlacesMap } from "@/components/PlacesMap";
import { ScreenHeader } from "@/components/ScreenHeader";
import { SignInPrompt } from "@/components/SignInPrompt";
import { TrackerPlans } from "@/components/TrackerPlans";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { useSession } from "@/lib/account";
import {
  addSafeZone,
  ApiError,
  getTracker,
  type GetTrackerOutput,
  listTrackerPositions,
  recordTrackerPosition,
  removeSafeZone,
  removeTracker,
  updateSafeZone,
} from "@/lib/api.gen";
import { tick } from "@/lib/haptics";
import { READABLE_WIDTH } from "@/lib/layout";
import { useMyLocation } from "@/lib/location";
import type { MapPlace, MapZone, PlacesMapHandle } from "@/lib/places-map";
import { symbolProps } from "@/lib/symbols";
import { hairline, space, useThemeColors } from "@/lib/theme";
import { type LivePosition, type LinkStatus, useTrackerLink } from "@/lib/tracker-link";
import { agoText, batteryLow, planLine, sizeText, ZONE_SIZES, zonesLeft } from "@/lib/tracking";
import { useLoad } from "@/lib/use-load";
import { cn } from "@/lib/utils";

type Zone = GetTrackerOutput["zones"][number];
type Position = NonNullable<GetTrackerOutput["position"]>;

const NO_PLACES: MapPlace[] = [];
const NO_TRAIL: Position[] = [];
const PATHS = [
  { label: "Off", hours: 0 },
  { label: "24 h", hours: 24 },
  { label: "7 days", hours: 168 },
  { label: "30 days", hours: 720 },
];
// A connected tracker reports more often than is worth keeping.
const SAVE_EVERY_MS = 10000;

const LINK_TEXT: Record<LinkStatus, string> = {
  unavailable: "This version of PetKeep can't connect to trackers over Bluetooth.",
  idle: "Connect to get live positions while the tracker is near your phone.",
  searching: "Looking for the tracker…",
  "not-found": "The tracker isn't in range. PetKeep keeps trying.",
  connected: "Connected over Bluetooth",
  off: "Bluetooth is off. Turn it on to connect to the tracker.",
  denied: "PetKeep isn't allowed to use Bluetooth.",
};

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={cn("min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-4 active:opacity-80", selected ? "bg-foreground" : "bg-secondary")}
    >
      <Text className={cn("font-strong text-[15px] leading-[20px]", selected ? "text-background" : "text-foreground")}>{label}</Text>
    </Pressable>
  );
}

export default function TrackerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const toast = useToast();
  const { height } = useWindowDimensions();
  const me = useMyLocation();
  const map = useRef<PlacesMapHandle>(null);
  const { session, loading: checking } = useSession();
  const signedIn = !!session;
  const { data, problem, loading, reload } = useLoad(`tracker:${id}:${signedIn}`, () =>
    signedIn ? getTracker({ id }) : Promise.resolve(undefined),
  );
  const tracker = data?.tracker;
  const active = tracker?.plan.active ?? false;
  const petName = tracker?.petName ?? "Tracker";

  const [zones, setZones] = useState<Zone[]>([]);
  const writing = useRef(0);
  const [live, setLive] = useState<Position | undefined>(undefined);
  const [hours, setHours] = useState(0);
  const [adding, setAdding] = useState(false);
  const [zoneName, setZoneName] = useState("Home");
  const [zoneSize, setZoneSize] = useState<number>(ZONE_SIZES[0]);
  const [savingZone, setSavingZone] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [pulling, setPulling] = useState(false);
  const [ringing, setRinging] = useState(false);

  useEffect(() => {
    // An answer that was asked for before a change went out would undo it on screen.
    if (data && writing.current === 0) setZones(data.zones);
  }, [data]);
  useEffect(() => {
    if (!loading) setPulling(false);
  }, [loading]);

  // Positions can also arrive from another phone, so the screen asks again while it is open.
  useFocusEffect(
    useCallback(() => {
      if (!active) return;
      const timer = setInterval(reload, 20000);
      return () => clearInterval(timer);
    }, [active, reload]),
  );

  const lastSaved = useRef(0);
  const receive = useCallback(
    (at: LivePosition) => {
      const now = Date.now();
      setLive({ latitude: at.latitude, longitude: at.longitude, battery: at.battery ?? null, at: new Date(now).toISOString() });
      if (now - lastSaved.current < SAVE_EVERY_MS) return;
      lastSaved.current = now;
      recordTrackerPosition({ id, latitude: at.latitude, longitude: at.longitude, ...(at.battery ? { battery: at.battery } : {}) }).catch((error: unknown) => {
        // The plan ran out while the screen was open.
        if (error instanceof ApiError && error.status === 403) reload();
      });
    },
    [id, reload],
  );
  const link = useTrackerLink(active ? tracker?.deviceId : undefined, receive);

  const saved = data?.position ?? undefined;
  const position = live && (!saved || live.at > saved.at) ? live : saved;
  // The map keeps the pet in view until the person moves it by hand; the centre button takes it back.
  const following = useRef(true);
  const lat = position?.latitude;
  const lng = position?.longitude;
  useEffect(() => {
    if (following.current && lat != null && lng != null) map.current?.flyTo({ latitude: lat, longitude: lng });
  }, [lat, lng]);
  const left = useMemo(() => zonesLeft(position, zones), [position, zones]);
  const mapZones = useMemo<MapZone[]>(
    () => zones.filter((zone) => zone.active).map((zone) => ({ ...zone, alert: left.some((out) => out.id === zone.id) })),
    [zones, left],
  );
  const path = useLoad(`path:${id}:${hours}`, () => (hours ? listTrackerPositions({ id, hours }).then((answer) => answer.positions) : Promise.resolve(NO_TRAIL)));
  const trail = hours ? (path.data ?? NO_TRAIL) : NO_TRAIL;

  const change = async (next: (zones: Zone[]) => Zone[], call: () => Promise<unknown>, failure: string) => {
    writing.current += 1;
    setZones(next);
    try {
      await call();
      return true;
    } catch {
      toast.show({ message: failure });
      return false;
    } finally {
      writing.current -= 1;
      reload();
    }
  };

  const removeZone = async (zone: Zone) => {
    const done = await change(
      (list) => list.filter((each) => each.id !== zone.id),
      () => removeSafeZone({ id: zone.id }),
      `${zone.name} couldn't be removed. Try again.`,
    );
    if (!done) return;
    toast.show({
      message: `${zone.name} removed`,
      action: {
        label: "Undo",
        onPress: () =>
          void change(
            (list) => list,
            async () => {
              const back = await addSafeZone({ id, name: zone.name, latitude: zone.latitude, longitude: zone.longitude, radius: zone.radius });
              if (!zone.active) await updateSafeZone({ id: back.id, active: false });
            },
            `${zone.name} couldn't be put back.`,
          ),
      },
    });
  };

  const addZone = async () => {
    if (!position || savingZone) return;
    setSavingZone(true);
    try {
      const zone = await addSafeZone({ id, name: zoneName.trim(), latitude: position.latitude, longitude: position.longitude, radius: zoneSize });
      setZones((list) => [...list, zone]);
      setAdding(false);
      setZoneName("Home");
      tick();
    } catch {
      toast.show({ message: "The safe zone couldn't be added. Try again." });
    } finally {
      setSavingZone(false);
    }
  };

  const remove = async () => {
    setConfirming(false);
    try {
      await removeTracker({ id });
      toast.show({ message: `${petName}'s tracker removed` });
      router.dismissTo("/find-my-pet");
    } catch {
      toast.show({ message: "The tracker couldn't be removed. Try again." });
    }
  };

  const ring = async () => {
    setRinging(true);
    const rang = await link.ring();
    setRinging(false);
    toast.show({ message: rang ? "The tracker is ringing" : "The tracker couldn't be reached" });
  };

  const refresh = (
    <RefreshControl
      refreshing={pulling}
      tintColor={colors.primary}
      onRefresh={() => {
        setPulling(true);
        reload();
      }}
    />
  );
  const column = { width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center" } as const;
  const removeRow = (
    <Pressable accessibilityRole="button" onPress={() => setConfirming(true)} className="min-h-[44px] items-center justify-center rounded-control active:bg-secondary">
      <Text className="font-strong text-destructive">Remove tracker</Text>
    </Pressable>
  );

  const linkAction =
    link.status === "idle" ? (
      <Button variant="tinted" onPress={link.connect}>
        Connect over Bluetooth
      </Button>
    ) : link.status === "not-found" || link.status === "off" ? (
      <Button variant="tinted" onPress={link.connect}>
        Try again
      </Button>
    ) : link.status === "denied" ? (
      <Button variant="tinted" onPress={() => void Linking.openSettings()}>
        Open Settings
      </Button>
    ) : link.status === "connected" ? (
      <Button variant="tinted" disabled={ringing} onPress={() => void ring()}>
        {ringing ? "Ringing…" : "Ring tracker"}
      </Button>
    ) : null;

  const header = (
    <View className="gap-group px-margin pb-item pt-inset">
      {left.length > 0 ? (
        <View accessibilityRole="alert" className="flex-row items-center gap-stack">
          <SymbolView {...symbolProps("exclamationmark.triangle.fill", { android: "warning" })} size={20} tintColor={colors.destructive} />
          <Text className="flex-1 font-strong">
            {petName} is outside {left.map((zone) => zone.name).join(" and ")}
          </Text>
        </View>
      ) : null}
      <View className="gap-inline">
        <Text variant="subtitle" className="text-[22px] leading-[28px]">
          {position ? `Seen ${agoText(position.at).toLowerCase()}` : "No position yet"}
        </Text>
        <Text variant="caption" className="text-[15px] leading-[20px]">
          {!position
            ? "The tracker hasn't reported where it is."
            : position.battery === null
              ? "Battery level not reported"
              : batteryLow(position.battery)
                ? `Battery ${position.battery}%, charge it soon`
                : `Battery ${position.battery}%`}
        </Text>
      </View>
      <View className="gap-stack">
        <View className="flex-row items-center gap-stack">
          {link.status === "searching" ? <ActivityIndicator color={colors.primary} /> : null}
          <Text className="flex-1 text-[15px] leading-[20px]">{LINK_TEXT[link.status]}</Text>
        </View>
        {linkAction}
      </View>
      <View className="gap-item">
        <Text variant="subtitle">Path</Text>
        <View className="flex-row flex-wrap gap-stack">
          {PATHS.map((option) => (
            <Chip
              key={option.hours}
              label={option.label}
              selected={hours === option.hours}
              onPress={() => {
                setHours(option.hours);
                tick();
              }}
            />
          ))}
        </View>
        {hours && path.problem ? (
          <Text variant="caption">The path couldn't be loaded. Choose it again to retry.</Text>
        ) : hours && path.data && !path.loading && path.data.length < 2 ? (
          <Text variant="caption">No movement was recorded in this time.</Text>
        ) : null}
      </View>
      <Text variant="subtitle">Safe zones</Text>
    </View>
  );

  const footer = (
    <View className="gap-group px-margin pt-item">
      {adding ? (
        <View className="gap-item">
          <Input value={zoneName} onChangeText={setZoneName} accessibilityLabel="Zone name" placeholder="Zone name" maxLength={40} className="font-body text-[17px]" />
          <View className="flex-row flex-wrap gap-stack">
            {ZONE_SIZES.map((size) => (
              <Chip key={size} label={sizeText(size)} selected={zoneSize === size} onPress={() => setZoneSize(size)} />
            ))}
          </View>
          <Text variant="caption">The zone is centred on where {petName} is now.</Text>
          <View className="flex-row gap-stack">
            <Button className="flex-1" disabled={savingZone} onPress={() => void addZone()}>
              {savingZone ? "Adding…" : "Add zone"}
            </Button>
            <Button variant="tinted" onPress={() => setAdding(false)}>
              Cancel
            </Button>
          </View>
        </View>
      ) : position ? (
        <Button variant="tinted" onPress={() => setAdding(true)}>
          Add a safe zone
        </Button>
      ) : (
        <Text variant="caption">A safe zone is centred on {petName}'s position, so one can be added once the tracker has reported it.</Text>
      )}
      <View className="gap-stack">
        <Text variant="caption" className="text-center">
          {tracker ? planLine(tracker.plan) : ""}
        </Text>
        {removeRow}
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScreenHeader title={petName} />
      {!signedIn ? (
        checking ? (
          <SkeletonRows count={3} />
        ) : (
          <SignInPrompt title="Sign in to find your pet" detail="Your trackers and their plans are kept with your PetKeep account." />
        )
      ) : problem && !data ? (
        <LoadProblemView what="This tracker" problem={problem} onRetry={reload} />
      ) : !tracker ? (
        <SkeletonRows count={4} />
      ) : !active ? (
        <ScrollView refreshControl={refresh} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ ...column, paddingBottom: insets.bottom + space.group }}>
          <TrackerPlans petName={petName} ended={tracker.plan.ended} />
          <View className="px-margin pt-group">{removeRow}</View>
        </ScrollView>
      ) : (
        <>
          <View style={{ height: Math.round(height * 0.36) }} className="bg-secondary">
            <PlacesMap ref={map} places={NO_PLACES} pet={position} zones={mapZones} trail={trail} me={me.coords} interactive onMoved={() => (following.current = false)} />
            {position ? (
              <View className="absolute right-item top-item">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Centre the map on ${petName}`}
                  onPress={() => {
                    tick();
                    following.current = true;
                    map.current?.flyTo(position, 17);
                  }}
                  className="min-h-[44px] min-w-[44px] items-center justify-center rounded-control bg-background active:bg-secondary"
                  style={{ borderWidth: hairline, borderColor: colors.border }}
                >
                  <SymbolView {...symbolProps("scope", { android: "my_location" })} size={20} tintColor={colors.foreground} />
                </Pressable>
              </View>
            ) : null}
          </View>
          <FlatList
            data={zones}
            keyExtractor={(zone) => zone.id}
            keyboardShouldPersistTaps="handled"
            refreshControl={refresh}
            ListHeaderComponent={header}
            ListFooterComponent={footer}
            ListEmptyComponent={
              <Text variant="caption" className="px-margin text-[15px] leading-[20px]">
                No safe zones yet. Add one to see when {petName} leaves it.
              </Text>
            }
            renderItem={({ item }) => (
              <View className="min-h-[56px] flex-row items-center gap-item pl-margin pr-stack">
                <View className="flex-1">
                  <Text numberOfLines={1} className="font-strong">
                    {item.name}
                  </Text>
                  <Text variant="caption">{sizeText(item.radius)} around its centre</Text>
                </View>
                <Switch
                  accessibilityLabel={`Alerts for ${item.name}`}
                  value={item.active}
                  trackColor={{ false: colors.border, true: colors.keep }}
                  onValueChange={(on) =>
                    void change(
                      (list) => list.map((each) => (each.id === item.id ? { ...each, active: on } : each)),
                      // A zone removed while its switch was still being saved has nothing left to change.
                      () =>
                        updateSafeZone({ id: item.id, active: on }).catch((error: unknown) => {
                          if (!(error instanceof ApiError && error.status === 404)) throw error;
                        }),
                      `${item.name} couldn't be changed. Try again.`,
                    )
                  }
                />
                <IconButton label={`Remove ${item.name}`} sf="trash" android="delete" onPress={() => void removeZone(item)} />
              </View>
            )}
            contentContainerStyle={{ ...column, paddingBottom: insets.bottom + space.group }}
          />
        </>
      )}
      <ActionSheet
        title={`Remove ${petName}'s tracker? Its recorded positions and safe zones are deleted too.`}
        actions={confirming ? [{ label: "Remove tracker", destructive: true, onPress: () => void remove() }] : null}
        onClose={() => setConfirming(false)}
      />
    </KeyboardAvoidingView>
  );
}
