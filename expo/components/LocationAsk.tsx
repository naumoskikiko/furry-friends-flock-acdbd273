import * as Linking from "expo-linking";
import { useState } from "react";
import { Modal, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { askForLocation, useMyLocation } from "@/lib/location";
import { space } from "@/lib/theme";

/**
 * Asking for the person's position, only once they tap something that needs it: a short explanation first, then
 * the system's own question. `ask` starts it and `primer` goes anywhere in the screen's tree.
 */
export function useLocationAsk() {
  const location = useMyLocation();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const [explaining, setExplaining] = useState(false);

  const ask = () => {
    if (location.status === "on") return;
    if (location.status === "unavailable") {
      toast.show({ message: "Your location needs the newest version of PetKeep" });
    } else if (location.status === "denied") {
      toast.show({
        message: "Location is turned off for PetKeep",
        action: { label: "Settings", onPress: () => void Linking.openSettings().catch(() => {}) },
      });
    } else {
      setExplaining(true);
    }
  };

  const proceed = async () => {
    setExplaining(false);
    const status = await askForLocation();
    if (status === "off" || status === "denied") toast.show({ message: "Location stays off. Places are listed by rating." });
  };

  const primer = (
    <Modal visible={explaining} transparent animationType="slide" onRequestClose={() => setExplaining(false)}>
      <View className="flex-1 justify-end">
        <Pressable accessibilityLabel="Not now" className="absolute inset-0 bg-foreground/30" onPress={() => setExplaining(false)} />
        <View className="gap-item rounded-t-hero bg-background px-margin pt-group" style={{ paddingBottom: insets.bottom + space.margin }}>
          <Text variant="title" accessibilityRole="header" className="text-[22px] leading-[28px]">
            See what's near you
          </Text>
          <Text className="text-muted-foreground">
            PetKeep uses your location to put the closest vets, stores, parks and cafes first and to show you on the map. It is
            used on this phone only while Explore is open.
          </Text>
          <Button className="mt-stack min-h-[52px]" onPress={() => void proceed()}>
            Continue
          </Button>
        </View>
      </View>
    </Modal>
  );

  return { location, ask, primer };
}
