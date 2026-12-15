import { Image } from "expo-image";
import { Link, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { FlatList, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadProblemView, SkeletonRows } from "@/components/LoadStates";
import { useAddToCart } from "@/components/ProductCard";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Thumb } from "@/components/Thumb";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { getProduct } from "@/lib/api.gen";
import { useCart } from "@/lib/cart";
import { formatMKD, maxQuantity } from "@/lib/cart-math";
import { READABLE_WIDTH, readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { hairline, space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const add = useAddToCart();
  const lines = useCart();
  const { data, problem, reload } = useLoad(id, () => getProduct({ id }));
  const product = data?.product;
  const photos = data?.photos ?? [];
  const side = Math.min(width, READABLE_WIDTH);
  const inCart = lines.find((line) => line.productId === id)?.quantity ?? 0;
  const limit = product ? maxQuantity(product.stock) : 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader title="Product" />
      {product ? (
        <>
          <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ ...readable, paddingBottom: space.group }}>
            {photos.length > 1 ? (
              <FlatList
                horizontal
                pagingEnabled
                data={photos}
                keyExtractor={(uri) => uri}
                showsHorizontalScrollIndicator={false}
                renderItem={({ item, index }) => (
                  <Image
                    source={{ uri: item }}
                    contentFit="cover"
                    transition={200}
                    accessibilityLabel={`${product.name}, photo ${index + 1} of ${photos.length}`}
                    style={{ width: side, height: side }}
                  />
                )}
              />
            ) : (
              <Thumb uri={photos[0] ?? null} width={side} radius={0} sf="bag.fill" android="shopping_bag" />
            )}
            <View className="gap-stack px-margin pt-inset">
              <Text variant="title" accessibilityRole="header">
                {product.name}
              </Text>
              <Text className="font-heavy text-[22px] leading-[28px]" style={{ fontVariant: ["tabular-nums"] }}>
                {formatMKD(product.price)}
              </Text>
              {product.stock != null && limit > 0 && limit <= 5 ? <Text className="font-strong text-[15px] leading-[21px] text-keep">Only {limit} left</Text> : null}
              {product.description ? <Text className="pt-inline text-[15px] leading-[21px]">{product.description}</Text> : null}
            </View>
            <Link href={{ pathname: "/store/[id]", params: { id: product.storeId } }} asChild>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={`Sold by ${product.storeName}`}
                className="mt-inset min-h-[56px] flex-row items-center gap-item px-margin active:bg-secondary"
                style={{ borderTopWidth: hairline, borderBottomWidth: hairline, borderColor: colors.border }}
              >
                <SymbolView {...symbolProps("storefront.fill")} size={22} tintColor={colors.keep} />
                <View className="flex-1">
                  <Text variant="caption">Sold by</Text>
                  <Text className="font-strong text-[15px] leading-[20px]">{product.storeName}</Text>
                </View>
                <SymbolView {...symbolProps("chevron.right")} size={16} tintColor={colors.mutedForeground} />
              </Pressable>
            </Link>
          </ScrollView>
          <View className="gap-stack px-margin pt-item" style={{ paddingBottom: insets.bottom + space.item, backgroundColor: colors.background }}>
            {inCart > 0 ? (
              <Text variant="caption" className="text-center">
                {inCart} in your cart
              </Text>
            ) : null}
            {limit === 0 ? (
              <Text className="min-h-[52px] text-center font-strong">Sold out</Text>
            ) : (
              <Button className="min-h-[52px]" onPress={() => add(product)}>
                Add to cart
              </Button>
            )}
          </View>
        </>
      ) : problem ? (
        <LoadProblemView what="This product" problem={problem} onRetry={reload} />
      ) : (
        <SkeletonRows count={3} />
      )}
    </View>
  );
}
