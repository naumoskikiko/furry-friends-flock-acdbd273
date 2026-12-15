import { useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/Avatar";
import { LoadProblemView, SkeletonRows } from "@/components/LoadStates";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { searchPeople, startConversation, type SearchPeopleOutput } from "@/lib/api.gen";
import { READABLE_WIDTH } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";
import { useDebounced, useLoad } from "@/lib/use-load";

type Person = SearchPeopleOutput["people"][number];

export default function NewChatScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [opening, setOpening] = useState<string | undefined>(undefined);
  const q = useDebounced(search.trim());
  const ready = q.length >= 2;
  const { data, loading, problem, reload } = useLoad(`people:${ready ? q : ""}`, () => (ready ? searchPeople({ q }) : Promise.resolve({ people: [] })));

  const open = async (person: Person) => {
    if (opening) return;
    setOpening(person.userId);
    try {
      const { conversationId } = await startConversation({ userId: person.userId });
      router.replace({ pathname: "/chat/[id]", params: { id: conversationId } });
    } catch {
      toast.show({ message: `The chat with ${person.name} couldn't be opened. Try again.` });
      setOpening(undefined);
    }
  };

  const empty = problem ? (
    <LoadProblemView what="People" problem={problem} onRetry={reload} />
  ) : !ready ? (
    <Text variant="caption" className="px-margin pt-group text-center text-[15px] leading-[20px]">
      Type a name or a username to find someone on PetKeep.
    </Text>
  ) : loading || !data ? (
    <SkeletonRows count={4} />
  ) : (
    <Text variant="caption" className="px-margin pt-group text-center text-[15px] leading-[20px]">
      Nobody found for "{q}".
    </Text>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScreenHeader title="New chat" />
      <FlatList
        data={problem || !ready ? [] : (data?.people ?? [])}
        keyExtractor={(person) => person.userId}
        ListHeaderComponent={
          <View className="px-margin pb-stack">
            <Input
              value={search}
              onChangeText={setSearch}
              placeholder="Search people"
              accessibilityLabel="Search people"
              autoFocus
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              clearButtonMode="while-editing"
              className="font-body text-[17px]"
            />
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Chat with ${item.name}`}
            onPress={() => void open(item)}
            className="min-h-[64px] flex-row items-center gap-item px-margin py-stack active:bg-secondary"
            style={{ opacity: opening && opening !== item.userId ? 0.5 : 1 }}
          >
            <Avatar name={item.name} uri={item.avatarUrl} size={44} />
            <View className="flex-1">
              <Text className="font-strong">{item.name}</Text>
              {item.username ? <Text variant="caption">@{item.username}</Text> : null}
            </View>
          </Pressable>
        )}
        ListEmptyComponent={empty}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center", paddingTop: space.inset, paddingBottom: insets.bottom + space.group }}
      />
    </KeyboardAvoidingView>
  );
}
