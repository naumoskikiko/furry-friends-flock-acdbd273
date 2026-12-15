import { View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import type { LoadProblem } from "@/lib/use-load";

/** Rows in the shape of a list that is on its way. */
export function SkeletonRows({ count = 5 }: { count?: number }) {
  return (
    <View accessibilityLabel="Loading" className="gap-inset px-margin pt-stack">
      {Array.from({ length: count }, (_, index) => (
        <View key={index} className="flex-row items-center gap-item">
          <View className="h-[56px] w-[56px] rounded-control bg-muted" />
          <View className="flex-1 gap-stack">
            <View className="h-[14px] w-3/5 rounded-control bg-muted" />
            <View className="h-[12px] w-2/5 rounded-control bg-muted" />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Square tiles in the shape of a product grid that is on its way. */
export function SkeletonGrid({ tile }: { tile: number }) {
  return (
    <View accessibilityLabel="Loading" className="flex-row flex-wrap gap-item px-margin pt-stack">
      {Array.from({ length: 4 }, (_, index) => (
        <View key={index} style={{ width: tile }} className="gap-stack">
          <View style={{ width: tile, height: tile }} className="rounded-card bg-muted" />
          <View className="h-[14px] w-4/5 rounded-control bg-muted" />
          <View className="h-[12px] w-2/5 rounded-control bg-muted" />
        </View>
      ))}
    </View>
  );
}

/** What failed, in plain words, with a way to try again. */
export function LoadProblemView({ what, problem, onRetry }: { what: string; problem: LoadProblem; onRetry: () => void }) {
  return (
    <View className="items-center gap-item px-margin pt-pause">
      <Text className="text-center">
        {problem === "unavailable" ? `${what} can't be reached from here right now.` : `${what} couldn't be loaded. Check your connection and try again.`}
      </Text>
      <Button variant="tinted" onPress={onRetry}>
        Try again
      </Button>
    </View>
  );
}
