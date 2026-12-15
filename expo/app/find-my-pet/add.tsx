import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ScreenHeader } from "@/components/ScreenHeader";
import { SignInPrompt } from "@/components/SignInPrompt";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { useSession } from "@/lib/account";
import { addTracker, ApiError } from "@/lib/api.gen";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";
import { bluetoothBuiltIn, findNearby, type LinkProblem, type NearbyTracker, readNearby } from "@/lib/tracker-link";

const PROBLEM: Record<LinkProblem, string> = {
  unavailable: "This phone can't look for trackers over Bluetooth. Type the code instead.",
  denied: "PetKeep isn't allowed to use Bluetooth. Allow it in Settings, or type the code instead.",
  off: "Bluetooth is off. Turn it on and look again, or type the code instead.",
};

export default function AddTrackerScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const toast = useToast();
  const { session, loading: checking } = useSession();
  const [petName, setPetName] = useState("");
  const [breed, setBreed] = useState("");
  const [code, setCode] = useState("");
  const [codeProblem, setCodeProblem] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [looking, setLooking] = useState(false);
  const [nearby, setNearby] = useState<NearbyTracker[] | undefined>(undefined);
  const [lookProblem, setLookProblem] = useState<LinkProblem | undefined>(undefined);
  const [reading, setReading] = useState<string | undefined>(undefined);
  const open = useRef(true);
  useEffect(
    () => () => {
      open.current = false;
    },
    [],
  );

  const ready = petName.trim().length > 0 && code.trim().length >= 3 && !saving;

  const look = async () => {
    setLooking(true);
    setLookProblem(undefined);
    setNearby([]);
    const problem = await findNearby((found) => {
      if (!open.current) return;
      setNearby((list) => {
        const rest = (list ?? []).filter((each) => each.bleId !== found.bleId);
        return [...rest, found].sort((a, b) => b.signal - a.signal);
      });
    });
    if (!open.current) return;
    setLooking(false);
    setLookProblem(problem);
  };

  const pick = async (found: NearbyTracker) => {
    setReading(found.bleId);
    const read = await readNearby(found.bleId);
    if (!open.current) return;
    setReading(undefined);
    if (!read) return toast.show({ message: "That tracker didn't answer. Keep it close and try again." });
    setCode(read.code);
    setCodeProblem(undefined);
    setNearby(undefined);
  };

  const save = async () => {
    if (!ready) return;
    setSaving(true);
    setCodeProblem(undefined);
    try {
      const tracker = await addTracker({ petName: petName.trim(), deviceId: code.trim(), ...(breed.trim() ? { breed: breed.trim() } : {}) });
      success();
      router.replace({ pathname: "/find-my-pet/[id]", params: { id: tracker.id } });
    } catch (error) {
      setSaving(false);
      if (error instanceof ApiError && error.status === 409) setCodeProblem("That tracker code is already registered.");
      else toast.show({ message: "The tracker couldn't be added. Try again." });
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScreenHeader title="Add a tracker" />
      {!session ? (
        checking ? null : (
          <SignInPrompt title="Sign in to add a tracker" detail="Your trackers are kept with your PetKeep account." />
        )
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: insets.bottom + space.group, gap: space.inset }}
        >
          <View className="gap-stack">
            <Text className="font-strong text-[15px] leading-[20px]">Pet's name</Text>
            <Input value={petName} onChangeText={setPetName} accessibilityLabel="Pet's name" autoCapitalize="words" maxLength={60} returnKeyType="next" className="font-body text-[17px]" />
          </View>
          <View className="gap-stack">
            <Text className="font-strong text-[15px] leading-[20px]">Breed (optional)</Text>
            <Input value={breed} onChangeText={setBreed} accessibilityLabel="Breed, optional" autoCapitalize="words" maxLength={60} returnKeyType="next" className="font-body text-[17px]" />
          </View>
          <View className="gap-stack">
            <Text className="font-strong text-[15px] leading-[20px]">Tracker code</Text>
            <Input
              value={code}
              onChangeText={(text) => {
                setCode(text);
                setCodeProblem(undefined);
              }}
              accessibilityLabel="Tracker code"
              placeholder="PK-XXXX-XXXX"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={64}
              returnKeyType="done"
              onSubmitEditing={() => void save()}
              className="font-body text-[17px]"
            />
            <Text variant="caption" className={codeProblem ? "text-destructive" : undefined}>
              {codeProblem ?? "The code is printed on the tracker."}
            </Text>
          </View>
          {bluetoothBuiltIn ? (
            <View className="gap-stack">
              <Button variant="tinted" disabled={looking} onPress={() => void look()}>
                {looking ? "Looking for trackers…" : "Find a tracker nearby"}
              </Button>
              {lookProblem ? (
                <View className="gap-stack">
                  <Text variant="caption">{PROBLEM[lookProblem]}</Text>
                  {lookProblem === "denied" ? (
                    <Button variant="ghost" onPress={() => void Linking.openSettings()}>
                      Open Settings
                    </Button>
                  ) : null}
                </View>
              ) : nearby && nearby.length === 0 && !looking ? (
                <Text variant="caption">No tracker was found. Switch it on, keep it next to the phone and look again.</Text>
              ) : null}
              {(nearby ?? []).map((found) => (
                <Pressable
                  key={found.bleId}
                  accessibilityRole="button"
                  accessibilityLabel={`Use ${found.name}`}
                  disabled={reading !== undefined}
                  onPress={() => void pick(found)}
                  className="min-h-[52px] flex-row items-center gap-item rounded-control bg-secondary px-inset active:opacity-80"
                >
                  <Text className="flex-1 font-strong">{found.name}</Text>
                  {reading === found.bleId ? <ActivityIndicator color={colors.primary} /> : <Text className="font-strong text-[15px] leading-[20px] text-primary">Use</Text>}
                </Pressable>
              ))}
            </View>
          ) : null}
          <Button disabled={!ready} className={ready ? "mt-stack" : "mt-stack opacity-50"} onPress={() => void save()}>
            {saving ? "Adding…" : "Add tracker"}
          </Button>
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}
