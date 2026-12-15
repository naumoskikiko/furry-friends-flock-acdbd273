import { Link, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ScreenHeader } from "@/components/ScreenHeader";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { authProblem, signInWithEmail, signUpWithEmail } from "@/lib/account";
import { READABLE_WIDTH } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

function Check({ checked, onChange, label }: { checked: boolean; onChange: (next: boolean) => void; label: string }) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      onPress={() => onChange(!checked)}
      className="min-h-[44px] flex-row items-center gap-item active:opacity-80"
    >
      <View className={cn("h-[24px] w-[24px] items-center justify-center rounded-[6px] border", checked ? "border-primary bg-primary" : "border-border bg-input")}>
        {checked ? <SymbolView {...symbolProps("checkmark")} size={16} tintColor={colors.primaryForeground} /> : null}
      </View>
      <Text className="flex-1 text-[15px] leading-[20px]">{label}</Text>
    </Pressable>
  );
}

export default function SignInScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [oldEnough, setOldEnough] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | undefined>(undefined);
  const [notice, setNotice] = useState<string | undefined>(undefined);

  const leave = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/chat");
  };

  const submit = async () => {
    if (busy) return;
    setNotice(undefined);
    if (!email.trim() || !password) return setProblem("Enter your email and password.");
    if (creating) {
      if (!name.trim()) return setProblem("Enter your name.");
      if (password.length < 8) return setProblem("Use a password of at least 8 characters.");
      if (!oldEnough) return setProblem("You need to be at least 13 to use PetKeep.");
      if (!agreed) return setProblem("Agree to the Terms and the Privacy Policy to continue.");
    }
    setProblem(undefined);
    setBusy(true);
    try {
      if (creating) {
        const result = await signUpWithEmail(name, email, password);
        if (result === "confirm-email") {
          setCreating(false);
          setPassword("");
          setNotice("Almost there. Open the link we emailed you, then sign in here.");
          return;
        }
        toast.show({ message: "Welcome to PetKeep" });
        leave();
        return;
      }
      const result = await signInWithEmail(email, password);
      if (result === "two-step") {
        setProblem("This account uses two-step sign-in, which the phone app can't do yet. Sign in on petkeepapp.com for now.");
        return;
      }
      leave();
    } catch (error) {
      setProblem(authProblem(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScreenHeader title={creating ? "Create account" : "Sign in"} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          width: "100%",
          maxWidth: READABLE_WIDTH,
          alignSelf: "center",
          paddingHorizontal: space.margin,
          paddingTop: space.inset,
          paddingBottom: insets.bottom + space.group,
          gap: space.item,
        }}
      >
        <Text variant="caption" className="text-[15px] leading-[20px]">
          {creating ? "One account for the phone app and petkeepapp.com." : "Use the email and password of your PetKeep account."}
        </Text>
        {notice ? (
          <View className="rounded-control bg-secondary px-4 py-3">
            <Text className="text-[15px] leading-[20px]">{notice}</Text>
          </View>
        ) : null}
        {creating ? (
          <Input value={name} onChangeText={setName} placeholder="Your name" accessibilityLabel="Your name" autoComplete="name" textContentType="name" returnKeyType="next" className="font-body text-[17px]" />
        ) : null}
        <Input
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          accessibilityLabel="Email"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
          className="font-body text-[17px]"
        />
        <Input
          value={password}
          onChangeText={setPassword}
          placeholder="Password"
          accessibilityLabel="Password"
          secureTextEntry
          autoCapitalize="none"
          autoComplete={creating ? "new-password" : "current-password"}
          textContentType={creating ? "newPassword" : "password"}
          returnKeyType="go"
          onSubmitEditing={submit}
          className="font-body text-[17px]"
        />
        {creating ? (
          <View>
            <Check checked={oldEnough} onChange={setOldEnough} label="I am at least 13 years old" />
            <Check checked={agreed} onChange={setAgreed} label="I agree to the Terms of Service and the Privacy Policy" />
          </View>
        ) : null}
        {problem ? (
          <Text accessibilityRole="alert" className="text-[15px] leading-[20px] text-destructive">
            {problem}
          </Text>
        ) : null}
        <Button onPress={submit} disabled={busy} className={busy ? "opacity-60" : undefined}>
          {busy ? "One moment…" : creating ? "Create account" : "Sign in"}
        </Button>
        <Button
          variant="ghost"
          onPress={() => {
            setCreating(!creating);
            setProblem(undefined);
          }}
        >
          {creating ? "I already have an account" : "Create an account"}
        </Button>
        <View className="flex-row flex-wrap justify-center gap-inset pt-stack">
          <Link href={{ pathname: "/legal/[slug]", params: { slug: "terms" } }} asChild>
            <Pressable accessibilityRole="link" className="min-h-[44px] justify-center active:opacity-60">
              <Text variant="caption" className="text-[15px] underline">
                Terms of Service
              </Text>
            </Pressable>
          </Link>
          <Link href={{ pathname: "/legal/[slug]", params: { slug: "privacy" } }} asChild>
            <Pressable accessibilityRole="link" className="min-h-[44px] justify-center active:opacity-60">
              <Text variant="caption" className="text-[15px] underline">
                Privacy Policy
              </Text>
            </Pressable>
          </Link>
          <Link href={{ pathname: "/legal/[slug]", params: { slug: "guidelines" } }} asChild>
            <Pressable accessibilityRole="link" className="min-h-[44px] justify-center active:opacity-60">
              <Text variant="caption" className="text-[15px] underline">
                Community Guidelines
              </Text>
            </Pressable>
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
