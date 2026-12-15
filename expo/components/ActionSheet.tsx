import { Modal, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { READABLE_WIDTH } from "@/lib/layout";
import { space } from "@/lib/theme";
import { cn } from "@/lib/utils";

export type SheetAction = { label: string; onPress: () => void; destructive?: boolean };

/** A short list of choices rising from the bottom edge, with Cancel last. */
export function ActionSheet({ title, actions, onClose }: { title: string; actions: SheetAction[] | null; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={actions !== null} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View className="flex-1 justify-end">
        <Pressable accessibilityLabel="Close" onPress={onClose} className="absolute inset-0 bg-black/40" />
        <View
          accessibilityViewIsModal
          className="rounded-t-card bg-card px-margin pt-inset"
          style={{ paddingBottom: insets.bottom + space.inset, width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center" }}
        >
          <Text variant="caption" className="pb-stack text-center text-[15px] leading-[20px]">
            {title}
          </Text>
          {(actions ?? []).map((action) => (
            <Pressable
              key={action.label}
              accessibilityRole="button"
              onPress={action.onPress}
              className="min-h-[52px] justify-center rounded-control px-2 active:bg-secondary"
            >
              <Text className={cn("font-strong", action.destructive ? "text-destructive" : "text-foreground")}>{action.label}</Text>
            </Pressable>
          ))}
          <Pressable accessibilityRole="button" onPress={onClose} className="mt-stack min-h-[48px] items-center justify-center rounded-control bg-secondary active:opacity-80">
            <Text className="font-strong">Cancel</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
