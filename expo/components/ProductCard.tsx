import { Link, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, View } from "react-native";

import { Thumb } from "@/components/Thumb";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import type { ListProductsOutput } from "@/lib/api.gen";
import { addToCart } from "@/lib/cart";
import { formatMKD, maxQuantity } from "@/lib/cart-math";
import { tick } from "@/lib/haptics";
import { symbolProps } from "@/lib/symbols";
import { radius, useThemeColors } from "@/lib/theme";

export type Product = ListProductsOutput["products"][number];

/** Puts one of a product in the cart and says so, or says why it could not. */
export function useAddToCart() {
  const toast = useToast();
  const router = useRouter();
  return (product: Product) => {
    const added = addToCart({
      productId: product.id,
      name: product.name,
      price: product.price,
      imageUrl: product.imageUrl,
      storeId: product.storeId,
      storeName: product.storeName,
      stock: product.stock,
    });
    if (added) {
      tick();
      toast.show({ message: `${product.name} added to cart`, action: { label: "View cart", onPress: () => router.push("/cart") } });
    } else {
      toast.show({ message: maxQuantity(product.stock) === 0 ? "This is sold out" : "That's all the store has left" });
    }
  };
}

/** A product in a grid: its square photo, name, store and price, with a quick add. */
export function ProductCard({ product, width, showStore = true }: { product: Product; width: number; showStore?: boolean }) {
  const colors = useThemeColors();
  const add = useAddToCart();
  const soldOut = maxQuantity(product.stock) === 0;
  return (
    <View style={{ width }}>
      <Link href={{ pathname: "/product/[id]", params: { id: product.id } }} asChild>
        <Pressable accessibilityRole="link" accessibilityLabel={`${product.name}, ${formatMKD(product.price)}`} className="gap-stack active:opacity-80">
          <Thumb uri={product.imageUrl} width={width} radius={radius.card} sf="bag.fill" android="shopping_bag" />
          <View>
            <Text className="font-strong text-[15px] leading-[20px]">{product.name}</Text>
            {showStore ? <Text variant="caption">{product.storeName}</Text> : null}
          </View>
        </Pressable>
      </Link>
      <View className="flex-row items-center justify-between">
        <Text className="flex-1 font-heavy text-[15px] leading-[20px]" style={{ fontVariant: ["tabular-nums"] }}>
          {soldOut ? "Sold out" : formatMKD(product.price)}
        </Text>
        {soldOut ? (
          <View className="min-h-[44px]" />
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Add ${product.name} to cart`}
            onPress={() => add(product)}
            className="min-h-[44px] min-w-[44px] items-end justify-center active:opacity-70"
          >
            <View className="h-[32px] w-[32px] items-center justify-center rounded-full bg-primary">
              <SymbolView {...symbolProps("plus")} size={18} tintColor={colors.primaryForeground} />
            </View>
          </Pressable>
        )}
      </View>
    </View>
  );
}
