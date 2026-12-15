import { Image } from "expo-image";
import { useLocalSearchParams } from "expo-router";
import { FlatList, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadProblemView, SkeletonGrid } from "@/components/LoadStates";
import { ProductCard } from "@/components/ProductCard";
import { Rating } from "@/components/Rating";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Thumb } from "@/components/Thumb";
import { Text } from "@/components/ui/Text";
import { getStore, listProducts } from "@/lib/api.gen";
import { formatMKD } from "@/lib/cart-math";
import { READABLE_WIDTH } from "@/lib/layout";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

export default function StoreScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const store = useLoad(`store:${id}`, () => getStore({ id }));
  const products = useLoad(`products:${id}`, () => listProducts({ storeId: id }));
  const tile = (Math.min(width, READABLE_WIDTH) - space.margin * 2 - space.item) / 2;
  const info = store.data;
  const list = products.data?.products;
  const problem = store.problem ?? products.problem;

  const delivery = info
    ? info.deliveryAvailable
      ? info.deliveryFee > 0
        ? `Delivery ${formatMKD(info.deliveryFee)}`
        : "Free delivery"
      : info.pickupAvailable
        ? "Pickup only"
        : undefined
    : undefined;

  const header = info ? (
    <View className="pb-inset">
      {info.bannerUrl ? (
        <Image
          source={{ uri: info.bannerUrl }}
          contentFit="cover"
          transition={200}
          accessibilityLabel={`${info.name} banner`}
          style={{ width: "100%", aspectRatio: 16 / 7, borderBottomWidth: hairline, borderColor: colors.border }}
        />
      ) : null}
      <View className="flex-row items-center gap-item px-margin pt-inset">
        <Thumb uri={info.logoUrl} width={64} radius={radius.control} sf="storefront.fill" android="storefront" />
        <View className="flex-1">
          <Text variant="title" accessibilityRole="header">
            {info.name}
          </Text>
          {info.location ? <Text variant="caption">{info.location}</Text> : null}
        </View>
        {info.rating != null ? <Rating value={info.rating} /> : null}
      </View>
      {info.description ? <Text className="px-margin pt-item text-[15px] leading-[21px]">{info.description}</Text> : null}
      {delivery ? <Text className="px-margin pt-stack font-strong text-[15px] leading-[21px] text-keep">{delivery}</Text> : null}
    </View>
  ) : undefined;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader title="Store" />
      <FlatList
        data={problem ? [] : (list ?? [])}
        numColumns={2}
        keyExtractor={(product) => product.id}
        renderItem={({ item }) => <ProductCard product={item} width={tile} showStore={false} />}
        columnWrapperStyle={{ gap: space.item, paddingHorizontal: space.margin }}
        ItemSeparatorComponent={() => <View style={{ height: space.inset }} />}
        ListHeaderComponent={problem ? undefined : header}
        ListEmptyComponent={
          problem ? (
            <LoadProblemView
              what="This store"
              problem={problem}
              onRetry={() => {
                store.reload();
                products.reload();
              }}
            />
          ) : list && info ? (
            <Text variant="caption" className="px-margin pt-group text-center text-[15px] leading-[20px]">
              This store has nothing on sale yet.
            </Text>
          ) : (
            <SkeletonGrid tile={tile} />
          )
        }
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center", paddingBottom: insets.bottom + space.group }}
      />
    </View>
  );
}
