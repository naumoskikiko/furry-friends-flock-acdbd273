import { useLocalSearchParams } from "expo-router";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadProblemView } from "@/components/LoadStates";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Text } from "@/components/ui/Text";
import { getLegalDocument } from "@/lib/api.gen";
import { READABLE_WIDTH } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

export default function LegalScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { data, problem, reload } = useLoad(`legal:${slug}`, () => getLegalDocument({ slug }));

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader title={data?.title ?? ""} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          width: "100%",
          maxWidth: READABLE_WIDTH,
          alignSelf: "center",
          paddingHorizontal: space.margin,
          paddingTop: space.inset,
          paddingBottom: insets.bottom + space.group,
        }}
      >
        {problem ? (
          <LoadProblemView what="This text" problem={problem} onRetry={reload} />
        ) : data ? (
          <Text className="text-[16px] leading-[24px]">{data.content}</Text>
        ) : (
          <View accessibilityLabel="Loading" className="gap-stack">
            {[90, 100, 96, 70, 100, 88, 60].map((width, index) => (
              <View key={index} style={{ width: `${width}%` }} className="h-[14px] rounded-control bg-muted" />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
