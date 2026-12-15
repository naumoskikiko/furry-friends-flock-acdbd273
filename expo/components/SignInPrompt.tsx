import { useRouter } from "expo-router";
import { View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";

/** Shown in place of something that needs an account, with the way in. */
export function SignInPrompt({ title, detail }: { title: string; detail: string }) {
  const router = useRouter();
  return (
    <View className="items-center gap-item px-margin pt-pause">
      <Text variant="subtitle" className="text-center text-[20px] leading-[26px]">
        {title}
      </Text>
      <Text variant="caption" className="text-center text-[15px] leading-[20px]">
        {detail}
      </Text>
      <Button className="mt-stack self-stretch" onPress={() => router.push("/sign-in")}>
        Sign in
      </Button>
    </View>
  );
}
