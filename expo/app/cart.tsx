import { useRouter } from "expo-router";
import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Stepper } from "@/components/native";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Thumb } from "@/components/Thumb";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { cartSnapshot, restoreCart, setCartQuantity, useCart } from "@/lib/cart";
import { formatMKD, maxQuantity, subtotal, type CartLine } from "@/lib/cart-math";
import { READABLE_WIDTH } from "@/lib/layout";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";

function Line({ line }: { line: CartLine }) {
  const toast = useToast();
  const change = (quantity: number) => {
    if (quantity > 0) {
      setCartQuantity(line.productId, quantity);
      return;
    }
    // Taken out at once, with a way back.
    const before = cartSnapshot();
    setCartQuantity(line.productId, 0);
    toast.show({ message: `${line.name} removed`, action: { label: "Undo", onPress: () => restoreCart(before) } });
  };
  return (
    <View className="flex-row items-center gap-item px-margin py-item">
      <Thumb uri={line.imageUrl} width={56} radius={radius.control} sf="bag.fill" android="shopping_bag" />
      <View className="flex-1">
        <Stepper
          label={line.name}
          detail={`${formatMKD(line.price)} each, from ${line.storeName}`}
          value={line.quantity}
          min={0}
          max={maxQuantity(line.stock)}
          onChange={change}
        />
      </View>
    </View>
  );
}

export default function CartScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const lines = useCart();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader title="Cart" />
      <FlatList
        data={lines}
        keyExtractor={(line) => line.productId}
        renderItem={({ item }) => <Line line={item} />}
        ItemSeparatorComponent={() => <View style={{ height: hairline, marginLeft: space.margin + 56 + space.item, backgroundColor: colors.border }} />}
        ListEmptyComponent={
          <View className="items-center gap-item px-margin pt-pause">
            <Text variant="subtitle" className="text-center">
              Your cart is empty
            </Text>
            <Text variant="caption" className="text-center text-[15px] leading-[20px]">
              Things you add in the Market wait here.
            </Text>
            <Button variant="tinted" onPress={() => router.navigate("/market")}>
              Browse the Market
            </Button>
          </View>
        }
        ListFooterComponent={
          lines.length > 0 ? (
            <View className="gap-stack px-margin pt-group">
              <View className="flex-row items-baseline justify-between">
                <Text variant="subtitle">Subtotal</Text>
                <Text className="font-heavy text-[22px] leading-[28px]" style={{ fontVariant: ["tabular-nums"] }}>
                  {formatMKD(subtotal(lines))}
                </Text>
              </View>
              <Text variant="caption">Delivery is added when you order.</Text>
              <Text variant="caption">Ordering from the phone app isn't open yet. Your cart stays saved on this phone.</Text>
            </View>
          ) : undefined
        }
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center", paddingTop: space.stack, paddingBottom: insets.bottom + space.group }}
      />
    </View>
  );
}
