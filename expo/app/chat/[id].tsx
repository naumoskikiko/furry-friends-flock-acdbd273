import { randomUUID } from "expo-crypto";
import { Image } from "expo-image";
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ActionSheet, type SheetAction } from "@/components/ActionSheet";
import { IconButton } from "@/components/IconButton";
import { LoadProblemView, SkeletonRows } from "@/components/LoadStates";
import { ScreenHeader } from "@/components/ScreenHeader";
import { SignInPrompt } from "@/components/SignInPrompt";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { useSession } from "@/lib/account";
import {
  ApiError,
  blockPerson,
  listMessages,
  markConversationRead,
  reportMessage,
  sendMessage,
  unblockPerson,
  type ListMessagesOutput,
} from "@/lib/api.gen";
import { breakTime, isBreak } from "@/lib/chat-time";
import { useMessagesDoorbell } from "@/lib/doorbell";
import { READABLE_WIDTH } from "@/lib/layout";
import { BackendUnavailableError } from "@/lib/lovable-api";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import type { LoadProblem } from "@/lib/use-load";
import { cn } from "@/lib/utils";

type Message = ListMessagesOutput["messages"][number];
type ChatInfo = ListMessagesOutput["conversation"];
type Pending = { tempId: string; text: string; failed: boolean };
type Row = { key: string; message?: Message; pending?: Pending };

const REPORT_REASONS = ["Spam", "Harassment or bullying", "Inappropriate content", "Scam or fraud", "Something else"];

/** The newest page laid over what the screen already holds, newest first. */
function merge(fresh: Message[], held: Message[]): Message[] {
  const newest = fresh[0];
  const oldest = fresh[fresh.length - 1];
  if (!newest || !oldest) return [];
  const ids = new Set(fresh.map((message) => message.id));
  const rest = held.filter((message) => !ids.has(message.id));
  // A message this phone just sent can be newer than an answer that was already on its way.
  const head = rest.filter((message) => message.mine && message.createdAt > newest.createdAt);
  const tail = rest.filter((message) => message.createdAt < oldest.createdAt);
  return [...head, ...fresh, ...tail];
}

function Bubble({
  message,
  pending,
  showName,
  onHold,
  onRetry,
}: {
  message?: Message;
  pending?: Pending;
  showName: boolean;
  onHold?: () => void;
  onRetry?: () => void;
}) {
  const mine = pending !== undefined || message?.mine === true;
  const text = pending?.text ?? message?.text ?? "";
  return (
    <View className={cn("px-margin py-[2px]", mine ? "items-end" : "items-start")}>
      {showName && message ? (
        <Text variant="caption" className="px-1 pb-[2px]">
          {message.senderName}
        </Text>
      ) : null}
      <Pressable
        accessibilityRole={onHold || onRetry ? "button" : "text"}
        accessibilityLabel={`${mine ? "You" : (message?.senderName ?? "")}: ${[message?.label, text].filter(Boolean).join(". ")}`}
        accessibilityHint={onHold ? "Hold to report or block" : onRetry ? "Tap to send again" : undefined}
        onLongPress={onHold}
        onPress={onRetry}
        delayLongPress={350}
        className={cn("max-w-[82%] overflow-hidden rounded-[20px]", mine ? "bg-primary" : "bg-secondary", pending && !pending.failed ? "opacity-60" : undefined)}
      >
        {message?.imageUrl ? <Image source={{ uri: message.imageUrl }} contentFit="cover" transition={150} style={{ width: 220, height: 220 }} /> : null}
        {message?.label || text ? (
          <View className="px-[14px] py-[9px]">
            {message?.label ? (
              <Text className={cn("font-strong text-[13px] leading-[18px]", mine ? "text-primary-foreground" : "text-muted-foreground")}>{message.label}</Text>
            ) : null}
            {text ? <Text className={mine ? "text-primary-foreground" : "text-foreground"}>{text}</Text> : null}
          </View>
        ) : null}
      </Pressable>
      {pending?.failed ? (
        <Text variant="caption" className="px-1 pt-[2px] text-destructive">
          Not sent. Tap the message to try again.
        </Text>
      ) : message?.edited ? (
        <Text variant="caption" className="px-1 pt-[2px]">
          Edited
        </Text>
      ) : null}
    </View>
  );
}

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const toast = useToast();
  const { session, loading: sessionLoading } = useSession();
  const userId = session?.user.id;

  const [info, setInfo] = useState<ChatInfo | undefined>(undefined);
  const [messages, setMessages] = useState<Message[]>([]);
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState<LoadProblem | undefined>(undefined);
  const [missing, setMissing] = useState(false);
  const [older, setOlder] = useState<string | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [pending, setPending] = useState<Pending[]>([]);
  const [draft, setDraft] = useState("");
  const [sheet, setSheet] = useState<{ title: string; actions: SheetAction[] } | null>(null);
  const run = useRef(0);
  const wentBack = useRef(false);
  const markedOnOpen = useRef(false);

  const refresh = useCallback(async () => {
    if (!userId) return;
    const mine = ++run.current;
    try {
      const page = await listMessages({ id });
      if (run.current !== mine) return;
      setInfo(page.conversation);
      setMessages((held) => merge(page.messages, held));
      // Until older pages were asked for, the newest page says whether there are any.
      if (!wentBack.current) setOlder(page.older);
      setProblem(undefined);
      setReady(true);
      // Once each time the chat is opened, whatever the newest page holds: unread messages can be further back.
      if (!markedOnOpen.current || page.messages.some((message) => !message.mine && !message.seen)) {
        markedOnOpen.current = true;
        markConversationRead({ id }).catch(() => {
          markedOnOpen.current = false;
        });
      }
    } catch (error) {
      if (run.current !== mine) return;
      if (error instanceof ApiError && error.status === 404) setMissing(true);
      else setProblem(error instanceof BackendUnavailableError ? "unavailable" : "failed");
    }
  }, [id, userId]);

  useMessagesDoorbell(userId, () => void refresh());
  useFocusEffect(
    useCallback(() => {
      markedOnOpen.current = false;
      void refresh();
    }, [refresh]),
  );

  const loadOlder = async () => {
    if (!older || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const page = await listMessages({ id, before: older });
      wentBack.current = true;
      setMessages((held) => {
        const ids = new Set(held.map((message) => message.id));
        return [...held, ...page.messages.filter((message) => !ids.has(message.id))];
      });
      setOlder(page.older);
    } catch {
      toast.show({ message: "Older messages couldn't be loaded. Try again." });
    } finally {
      setLoadingOlder(false);
    }
  };

  const deliver = async (item: Pending) => {
    setPending((list) => list.map((entry) => (entry.tempId === item.tempId ? { ...entry, failed: false } : entry)));
    try {
      const sent = await sendMessage({ id, text: item.text, clientTempId: item.tempId });
      setMessages((held) => (held.some((message) => message.id === sent.id) ? held : [sent, ...held]));
      setPending((list) => list.filter((entry) => entry.tempId !== item.tempId));
    } catch {
      setPending((list) => list.map((entry) => (entry.tempId === item.tempId ? { ...entry, failed: true } : entry)));
    }
  };

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    const item: Pending = { tempId: randomUUID(), text, failed: false };
    setDraft("");
    setPending((list) => [...list, item]);
    void deliver(item);
  };

  const block = async (personId: string, name: string) => {
    setSheet(null);
    try {
      await blockPerson({ userId: personId });
    } catch {
      toast.show({ message: `${name} couldn't be blocked. Try again.` });
      return;
    }
    // Everything they wrote leaves the screen, older pages included.
    setMessages((held) => held.filter((message) => message.senderId !== personId));
    const showAgain = () => {
      // Start from the newest page again, so their messages come back in order.
      wentBack.current = false;
      return refresh();
    };
    toast.show({
      message: `${name} blocked`,
      action: { label: "Undo", onPress: () => void unblockPerson({ userId: personId }).then(showAgain, showAgain) },
    });
    // A chat between two closes; in a group their messages drop out of view.
    if (info && !info.isGroup && router.canGoBack()) router.back();
    else void refresh();
  };

  const report = async (message: Message, reason: string) => {
    setSheet(null);
    try {
      await reportMessage({ id: message.id, reason });
      toast.show({ message: "Reported. Our team reviews reports within 24 hours." });
    } catch {
      toast.show({ message: "The report couldn't be sent. Try again." });
    }
  };

  const holdMessage = (message: Message) =>
    setSheet({
      title: `Message from ${message.senderName}`,
      actions: [
        {
          label: "Report message",
          onPress: () =>
            setSheet({
              title: "Why are you reporting this message?",
              actions: REPORT_REASONS.map((reason) => ({ label: reason, onPress: () => void report(message, reason) })),
            }),
        },
        { label: `Block ${message.senderName}`, destructive: true, onPress: () => void block(message.senderId, message.senderName) },
      ],
    });

  const other = info && !info.isGroup && info.otherUserId ? { id: info.otherUserId, name: info.title } : undefined;

  const rows: Row[] = [
    ...[...pending].reverse().map((item) => ({ key: item.tempId, pending: item })),
    // A message this phone is still showing as pending is not listed twice.
    ...messages.filter((message) => !pending.some((item) => item.tempId === message.clientTempId)).map((message) => ({ key: message.id, message })),
  ];
  const newestMine = messages.find((message) => message.mine);

  const body = !userId ? (
    sessionLoading ? (
      <SkeletonRows />
    ) : (
      <SignInPrompt title="Sign in to chat" detail="This chat opens once you're signed in to your PetKeep account." />
    )
  ) : missing ? (
    <View className="items-center gap-item px-margin pt-pause">
      <Text className="text-center">This chat isn't available anymore.</Text>
      <Button variant="tinted" onPress={() => (router.canGoBack() ? router.back() : router.replace("/chat"))}>
        Back to chats
      </Button>
    </View>
  ) : !ready ? (
    problem ? (
      <LoadProblemView what="This chat" problem={problem} onRetry={() => void refresh()} />
    ) : (
      <SkeletonRows />
    )
  ) : (
    <>
      <FlatList
        inverted
        data={rows}
        keyExtractor={(row) => row.key}
        renderItem={({ item, index }) => {
          if (item.pending) return <Bubble pending={item.pending} showName={false} {...(item.pending.failed ? { onRetry: () => void deliver(item.pending!) } : {})} />;
          const message = item.message!;
          const olderMessage = rows[index + 1]?.message;
          const timeBreak = isBreak(message.createdAt, olderMessage?.createdAt);
          if (message.kind === "system") {
            return (
              <View className="items-center px-margin py-stack">
                <Text variant="caption" className="text-center">
                  {message.text}
                </Text>
              </View>
            );
          }
          const showName = info?.isGroup === true && !message.mine && (timeBreak || olderMessage?.senderId !== message.senderId || olderMessage?.kind === "system");
          return (
            <View>
              {timeBreak ? (
                <Text variant="caption" className="pb-stack pt-inset text-center">
                  {breakTime(message.createdAt)}
                </Text>
              ) : null}
              <Bubble message={message} showName={showName} {...(message.mine ? {} : { onHold: () => holdMessage(message) })} />
              {message === newestMine && message.seen ? (
                <Text variant="caption" className="px-margin pt-[2px] text-right">
                  Seen
                </Text>
              ) : null}
            </View>
          );
        }}
        onEndReached={() => void loadOlder()}
        onEndReachedThreshold={0.4}
        ListFooterComponent={loadingOlder ? <ActivityIndicator style={{ paddingVertical: space.inset }} color={colors.mutedForeground} /> : undefined}
        ListEmptyComponent={
          // An inverted list draws its empty state upside down, so it is turned back.
          <View style={{ transform: [{ scaleY: -1 }] }} className="items-center px-margin py-pause">
            <Text variant="caption" className="text-center text-[15px] leading-[20px]">
              No messages yet. Say hello.
            </Text>
          </View>
        }
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        style={{ flex: 1 }}
        contentContainerStyle={{ width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center", paddingVertical: space.stack }}
      />
      <View style={{ paddingBottom: insets.bottom + space.stack, width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center" }} className="px-margin pt-stack">
        {info?.blocked && other ? (
          <View className="items-center gap-stack">
            <Text variant="caption" className="text-center text-[15px] leading-[20px]">
              You blocked {other.name}.
            </Text>
            <Button variant="tinted" onPress={() => void unblockPerson({ userId: other.id }).then(refresh, refresh)}>
              Unblock
            </Button>
          </View>
        ) : (
          <View className="flex-row items-end gap-stack">
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Message"
              placeholderTextColor={colors.mutedForeground}
              accessibilityLabel="Message"
              multiline
              rows={1}
              maxLength={4000}
              className="max-h-[120px] min-h-[44px] flex-1 rounded-[22px] bg-input px-4 py-[11px] font-body text-[17px] leading-[22px] text-foreground"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Send"
              accessibilityState={{ disabled: !draft.trim() }}
              disabled={!draft.trim()}
              onPress={send}
              className={cn("h-[44px] w-[44px] items-center justify-center rounded-full bg-primary active:opacity-80", draft.trim() ? undefined : "opacity-40")}
            >
              <SymbolView {...symbolProps("paperplane.fill", { android: "send" })} size={20} tintColor={colors.primaryForeground} />
            </Pressable>
          </View>
        )}
      </View>
    </>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? insets.top + 44 : 0}
    >
      <ScreenHeader title={info?.title ?? "Chat"} />
      {other && !info?.blocked ? (
        <Stack.Screen
          options={{
            headerRight: () => (
              <IconButton
                label="More"
                sf="ellipsis"
                android="more_horiz"
                onPress={() =>
                  setSheet({
                    title: other.name,
                    actions: [{ label: `Block ${other.name}`, destructive: true, onPress: () => void block(other.id, other.name) }],
                  })
                }
              />
            ),
          }}
        />
      ) : null}
      {body}
      <ActionSheet title={sheet?.title ?? ""} actions={sheet?.actions ?? null} onClose={() => setSheet(null)} />
    </KeyboardAvoidingView>
  );
}
