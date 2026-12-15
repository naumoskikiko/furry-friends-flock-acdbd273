import { Link, useRouter, type Href } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/Avatar";
import { ScreenHeader } from "@/components/ScreenHeader";
import { SignInPrompt } from "@/components/SignInPrompt";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { signOut, useSession } from "@/lib/account";
import { deleteAccount, getMe } from "@/lib/api.gen";
import { READABLE_WIDTH } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { hairline, space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

function Row({ label, href }: { label: string; href: Href }) {
  const colors = useThemeColors();
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="link" className="min-h-[52px] flex-row items-center justify-between px-inset active:bg-secondary">
        <Text className="flex-1">{label}</Text>
        <SymbolView {...symbolProps("chevron.right")} size={18} tintColor={colors.mutedForeground} />
      </Pressable>
    </Link>
  );
}

function Account({ email }: { email: string | undefined }) {
  const colors = useThemeColors();
  const router = useRouter();
  const toast = useToast();
  const { data: me } = useLoad("me", getMe);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [problem, setProblem] = useState(false);
  const name = me?.name ?? email ?? "Your account";
  const line = <View style={{ height: hairline, backgroundColor: colors.border, marginLeft: space.inset }} />;

  // Back to the tabs the person came from, rather than a second copy of them on top.
  const home = () => {
    if (router.canGoBack()) router.dismissAll();
    else router.replace("/");
  };

  const leave = async () => {
    await signOut();
    home();
  };

  const remove = async () => {
    setDeleting(true);
    setProblem(false);
    try {
      await deleteAccount();
      await signOut();
      toast.show({ message: "Your account was deleted" });
      home();
    } catch {
      setProblem(true);
      setDeleting(false);
    }
  };

  return (
    <>
      <View className="flex-row items-center gap-item">
        <Avatar name={name} uri={me?.avatarUrl ?? null} size={56} />
        <View className="flex-1">
          <Text className="font-strong text-[20px] leading-[26px]">{name}</Text>
          <Text variant="caption" className="text-[15px] leading-[20px]">
            {[me?.username ? `@${me.username}` : null, email].filter(Boolean).join(" · ")}
          </Text>
        </View>
      </View>

      <View className="overflow-hidden rounded-card bg-card">
        <Row label="Blocked people" href="/blocked" />
        {line}
        <Row label="Privacy Policy" href={{ pathname: "/legal/[slug]", params: { slug: "privacy" } }} />
        {line}
        <Row label="Terms of Service" href={{ pathname: "/legal/[slug]", params: { slug: "terms" } }} />
        {line}
        <Row label="Community Guidelines" href={{ pathname: "/legal/[slug]", params: { slug: "guidelines" } }} />
      </View>

      <Button variant="tinted" onPress={() => void leave()}>
        Sign out
      </Button>

      {confirming ? (
        <View className="gap-item rounded-card bg-card p-inset">
          <Text className="font-strong">Delete your account for good?</Text>
          <Text variant="caption" className="text-[15px] leading-[20px]">
            Your profile, pets, posts and messages are removed from PetKeep, on the phone and on the web. This can't be undone.
          </Text>
          {problem ? (
            <Text accessibilityRole="alert" className="text-[15px] leading-[20px] text-destructive">
              Your account couldn't be deleted. Check your connection and try again.
            </Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            disabled={deleting}
            onPress={() => void remove()}
            className="min-h-[44px] items-center justify-center rounded-control bg-destructive px-4 active:opacity-80"
          >
            <Text className="font-strong text-destructive-foreground">{deleting ? "Deleting…" : "Delete my account"}</Text>
          </Pressable>
          <Button variant="ghost" disabled={deleting} onPress={() => setConfirming(false)}>
            Keep my account
          </Button>
        </View>
      ) : (
        <Pressable accessibilityRole="button" onPress={() => setConfirming(true)} className="min-h-[44px] items-center justify-center active:opacity-60">
          <Text className="text-destructive">Delete account</Text>
        </Pressable>
      )}
    </>
  );
}

export default function AccountScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { session, loading } = useSession();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader title="Account" />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          width: "100%",
          maxWidth: READABLE_WIDTH,
          alignSelf: "center",
          paddingHorizontal: space.margin,
          paddingTop: space.inset,
          paddingBottom: insets.bottom + space.group,
          gap: space.inset,
        }}
      >
        {loading ? (
          <View accessibilityLabel="Loading" className="h-[56px] rounded-card bg-muted" />
        ) : session ? (
          <Account email={session.user.email} />
        ) : (
          <SignInPrompt title="You're not signed in" detail="Sign in to chat and manage your PetKeep account." />
        )}
      </ScrollView>
    </View>
  );
}
