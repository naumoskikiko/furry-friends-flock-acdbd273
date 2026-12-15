import { Link, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { FlatList, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/Avatar";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { IconButton } from "@/components/IconButton";
import { LoadProblemView, SkeletonRows } from "@/components/LoadStates";
import { SignInPrompt } from "@/components/SignInPrompt";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useSession } from "@/lib/account";
import { listConversations, type ListConversationsOutput } from "@/lib/api.gen";
import { listTime } from "@/lib/chat-time";
import { useMessagesDoorbell } from "@/lib/doorbell";
import { READABLE_WIDTH } from "@/lib/layout";
import { hairline, space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";
import { cn } from "@/lib/utils";

type Conversation = ListConversationsOutput["conversations"][number];

function ConversationRow({ conversation }: { conversation: Conversation }) {
  const unread = conversation.unreadCount > 0;
  const last = conversation.lastMessage;
  const preview = last ? `${last.mine ? "You: " : ""}${last.preview}` : "No messages yet";
  return (
    <Link href={{ pathname: "/chat/[id]", params: { id: conversation.id } }} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${conversation.title}${unread ? `, ${conversation.unreadCount} unread` : ""}. ${preview}`}
        className="min-h-[76px] flex-row items-center gap-item px-margin py-stack active:bg-secondary"
      >
        <Avatar name={conversation.title} uri={conversation.avatarUrl} size={52} />
        <View className="flex-1">
          <View className="flex-row items-baseline gap-stack">
            <Text numberOfLines={1} className="flex-1 font-strong">
              {conversation.title}
            </Text>
            {last ? <Text variant="caption">{listTime(last.at)}</Text> : null}
          </View>
          <View className="flex-row items-center gap-stack">
            <Text numberOfLines={1} className={cn("flex-1 text-[15px] leading-[20px]", unread ? "font-strong text-foreground" : "text-muted-foreground")}>
              {preview}
            </Text>
            {unread ? (
              <View className="min-w-[22px] items-center justify-center rounded-full bg-primary px-[6px] py-[2px]">
                <Text className="font-heavy text-[12px] leading-[16px] text-primary-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                  {conversation.unreadCount > 99 ? "99+" : conversation.unreadCount}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </Pressable>
    </Link>
  );
}

function ChatList({ userId }: { userId: string }) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const router = useRouter();
  const { data, loading, problem, reload } = useLoad(`chats:${userId}`, listConversations);
  const [pulling, setPulling] = useState(false);
  const conversations = data?.conversations;

  useMessagesDoorbell(userId, reload);
  // Coming back from a chat: what was unread there is read now.
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );
  useEffect(() => {
    if (!loading) setPulling(false);
  }, [loading]);

  const header = (
    <View className="flex-row items-center px-margin pb-stack">
      <Text variant="title" className="flex-1" accessibilityRole="header">
        Chat
      </Text>
      <IconButton label="New chat" sf="square.and.pencil" android="edit_square" onPress={() => router.push("/chat/new")} />
      <IconButton label="Account" sf="person.circle" android="account_circle" onPress={() => router.push("/account")} />
    </View>
  );

  const empty = problem ? (
    <LoadProblemView what="Your chats" problem={problem} onRetry={reload} />
  ) : conversations ? (
    <View className="items-center gap-item px-margin pt-pause">
      <Text variant="subtitle" className="text-center">
        No chats yet
      </Text>
      <Text variant="caption" className="text-center text-[15px] leading-[20px]">
        Messages with other PetKeep people show up here.
      </Text>
      <Button variant="tinted" onPress={() => router.push("/chat/new")}>
        Start a chat
      </Button>
    </View>
  ) : (
    <SkeletonRows />
  );

  return (
    <FlatList
      data={problem && !conversations ? [] : (conversations ?? [])}
      keyExtractor={(conversation) => conversation.id}
      renderItem={({ item }) => <ConversationRow conversation={item} />}
      ItemSeparatorComponent={() => <View style={{ height: hairline, marginLeft: space.margin + 52 + space.item, backgroundColor: colors.border }} />}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      refreshing={pulling}
      onRefresh={() => {
        setPulling(true);
        reload();
      }}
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
  );
}

export default function ChatTab() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { session, loading } = useSession();

  if (session) return <ChatList userId={session.user.id} />;
  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + space.stack }}>
      <View style={{ width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center" }}>
        <Text variant="title" className="px-margin" accessibilityRole="header">
          Chat
        </Text>
        {loading ? <SkeletonRows /> : <SignInPrompt title="Sign in to chat" detail="Message other pet people, sitters and stores on PetKeep. Feed, Explore and Market stay open without an account." />}
      </View>
    </View>
  );
}
