import { Link, useFocusEffect, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadProblemView, SkeletonRows } from "@/components/LoadStates";
import { ScreenHeader } from "@/components/ScreenHeader";
import { SignInPrompt } from "@/components/SignInPrompt";
import { Thumb } from "@/components/Thumb";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useSession } from "@/lib/account";
import { listTrackers } from "@/lib/api.gen";
import { READABLE_WIDTH } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { radius, space, useThemeColors } from "@/lib/theme";
import { planLine } from "@/lib/tracking";
import { useLoad } from "@/lib/use-load";

export default function FindMyPetScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { session, loading: checking } = useSession();
  const signedIn = !!session;
  const { data, problem, loading, reload } = useLoad(signedIn ? "trackers" : "trackers:signed-out", () =>
    signedIn ? listTrackers() : Promise.resolve({ trackers: [] }),
  );
  const [pulling, setPulling] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (signedIn) reload();
    }, [signedIn, reload]),
  );
  useEffect(() => {
    if (!loading) setPulling(false);
  }, [loading]);

  const trackers = signedIn && !problem ? (data?.trackers ?? []) : [];
  const add = () => router.push("/find-my-pet/add");

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader title="Find My Pet" />
      {!signedIn ? (
        checking ? (
          <SkeletonRows count={3} />
        ) : (
          <SignInPrompt title="Sign in to find your pet" detail="Your trackers and their plans are kept with your PetKeep account." />
        )
      ) : (
        <FlatList
          data={trackers}
          keyExtractor={(tracker) => tracker.id}
          refreshControl={
            <RefreshControl
              refreshing={pulling}
              tintColor={colors.primary}
              onRefresh={() => {
                setPulling(true);
                reload();
              }}
            />
          }
          renderItem={({ item }) => (
            <Link href={{ pathname: "/find-my-pet/[id]", params: { id: item.id } }} asChild>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={`${item.petName}, ${planLine(item.plan)}`}
                className="min-h-[72px] flex-row items-center gap-item px-margin py-stack active:bg-secondary"
              >
                <Thumb uri={item.photoUrl} width={56} radius={radius.control} sf="pawprint.fill" android="pets" />
                <View className="flex-1">
                  <Text numberOfLines={1} className="font-strong">
                    {item.petName}
                  </Text>
                  <Text variant="caption" numberOfLines={1}>
                    {planLine(item.plan)}
                  </Text>
                </View>
                <SymbolView {...symbolProps("chevron.right")} size={16} tintColor={colors.mutedForeground} />
              </Pressable>
            </Link>
          )}
          ListEmptyComponent={
            problem ? (
              <LoadProblemView what="Your trackers" problem={problem} onRetry={reload} />
            ) : data ? (
              <View className="items-center gap-stack px-margin pt-pause">
                <Text variant="subtitle" className="text-center">
                  No trackers yet
                </Text>
                <Text variant="caption" className="text-center text-[15px] leading-[20px]">
                  Add the tracker on your pet's collar to see where they are.
                </Text>
              </View>
            ) : (
              <SkeletonRows count={3} />
            )
          }
          ListFooterComponent={
            data && !problem ? (
              <View className="px-margin pt-group">
                <Button onPress={add}>Add a tracker</Button>
              </View>
            ) : undefined
          }
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={{
            width: "100%",
            maxWidth: READABLE_WIDTH,
            alignSelf: "center",
            paddingTop: space.stack,
            paddingBottom: insets.bottom + space.group,
          }}
        />
      )}
    </View>
  );
}
