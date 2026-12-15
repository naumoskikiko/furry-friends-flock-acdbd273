import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/Avatar";
import { LoadProblemView, SkeletonRows } from "@/components/LoadStates";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { blockPerson, listBlockedPeople, unblockPerson, type ListBlockedPeopleOutput } from "@/lib/api.gen";
import { READABLE_WIDTH } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

type Person = ListBlockedPeopleOutput["people"][number];

export default function BlockedScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { data, problem, reload } = useLoad("blocked", listBlockedPeople);

  const unblock = async (person: Person) => {
    try {
      await unblockPerson({ userId: person.userId });
      reload();
      toast.show({
        message: `${person.name} unblocked`,
        action: { label: "Undo", onPress: () => void blockPerson({ userId: person.userId }).then(reload, reload) },
      });
    } catch {
      toast.show({ message: `${person.name} couldn't be unblocked. Try again.` });
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader title="Blocked people" />
      <FlatList
        data={problem ? [] : (data?.people ?? [])}
        keyExtractor={(person) => person.userId}
        renderItem={({ item }) => (
          <View className="min-h-[64px] flex-row items-center gap-item px-margin py-stack">
            <Avatar name={item.name} uri={item.avatarUrl} size={44} />
            <View className="flex-1">
              <Text className="font-strong">{item.name}</Text>
              {item.username ? <Text variant="caption">@{item.username}</Text> : null}
            </View>
            <Button variant="tinted" accessibilityLabel={`Unblock ${item.name}`} onPress={() => void unblock(item)}>
              Unblock
            </Button>
          </View>
        )}
        ListEmptyComponent={
          problem ? (
            <LoadProblemView what="Blocked people" problem={problem} onRetry={reload} />
          ) : data ? (
            <View className="items-center gap-stack px-margin pt-pause">
              <Text variant="subtitle" className="text-center">
                Nobody is blocked
              </Text>
              <Text variant="caption" className="text-center text-[15px] leading-[20px]">
                To block someone, hold one of their messages in a chat.
              </Text>
            </View>
          ) : (
            <SkeletonRows count={3} />
          )
        }
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center", paddingTop: space.stack, paddingBottom: insets.bottom + space.group }}
      />
    </View>
  );
}
