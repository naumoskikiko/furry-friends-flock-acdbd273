import { Link } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { FlatList, Platform, Pressable, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { LoadProblemView, SkeletonGrid, SkeletonRows } from "@/components/LoadStates";
import { SegmentedControl } from "@/components/native";
import { ProductCard } from "@/components/ProductCard";
import { Rating } from "@/components/Rating";
import { Thumb } from "@/components/Thumb";
import { Text } from "@/components/ui/Text";
import { listProducts, listStores, type ListStoresOutput } from "@/lib/api.gen";
import { useCart } from "@/lib/cart";
import { formatMKD, itemCount, subtotal } from "@/lib/cart-math";
import { READABLE_WIDTH } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";
import { useLoad } from "@/lib/use-load";

type Store = ListStoresOutput["stores"][number];
type Section = "discover" | "stores";

const SECTIONS: { label: string; value: Section }[] = [
  { label: "Discover", value: "discover" },
  { label: "Stores", value: "stores" },
];

function StoreRow({ store }: { store: Store }) {
  return (
    <Link href={{ pathname: "/store/[id]", params: { id: store.id } }} asChild>
      <Pressable accessibilityRole="link" accessibilityLabel={store.name} className="min-h-[72px] flex-row items-center gap-item px-margin py-stack active:bg-secondary">
        <Thumb uri={store.logoUrl} width={56} radius={radius.control} sf="storefront.fill" android="storefront" />
        <View className="flex-1">
          <Text className="font-strong">{store.name}</Text>
          <Text variant="caption">{store.location ?? "Pet store"}</Text>
        </View>
        {store.rating != null ? <Rating value={store.rating} /> : null}
      </Pressable>
    </Link>
  );
}

function CartButton() {
  const colors = useThemeColors();
  const lines = useCart();
  const count = itemCount(lines);
  return (
    <Link href="/cart" asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={count > 0 ? `Cart, ${count} ${count === 1 ? "item" : "items"}, ${formatMKD(subtotal(lines))}` : "Cart, empty"}
        className={count > 0 ? "min-h-[44px] flex-row items-center gap-stack rounded-full bg-primary px-4 active:opacity-80" : "min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-secondary active:opacity-80"}
      >
        <SymbolView {...symbolProps("cart.fill", { android: "shopping_cart" })} size={20} tintColor={count > 0 ? colors.primaryForeground : colors.foreground} />
        {count > 0 ? (
          <Text className="font-heavy text-[15px] leading-[20px] text-primary-foreground" style={{ fontVariant: ["tabular-nums"] }}>
            {formatMKD(subtotal(lines))}
          </Text>
        ) : null}
      </Pressable>
    </Link>
  );
}

export default function MarketScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const { width } = useWindowDimensions();
  const [section, setSection] = useState<Section>("discover");
  const products = useLoad("products", () => listProducts());
  const stores = useLoad("stores", () => listStores());
  const tile = (Math.min(width, READABLE_WIDTH) - space.margin * 2 - space.item) / 2;

  const header = (
    <View className="gap-item px-margin pb-inset">
      <View className="min-h-[44px] flex-row items-center justify-between">
        <Text variant="title" accessibilityRole="header">
          Market
        </Text>
        <CartButton />
      </View>
      <SegmentedControl options={SECTIONS} value={section} onChange={setSection} />
    </View>
  );

  const contentContainerStyle = {
    width: "100%",
    maxWidth: READABLE_WIDTH,
    alignSelf: "center",
    paddingTop: Platform.OS === "ios" ? space.stack : insets.top + space.stack,
    paddingBottom: clearance + space.group,
  } as const;

  if (section === "stores") {
    const list = stores.data?.stores;
    return (
      <FlatList
        key="stores"
        data={stores.problem ? [] : (list ?? [])}
        keyExtractor={(store) => store.id}
        renderItem={({ item }) => <StoreRow store={item} />}
        ItemSeparatorComponent={() => <View style={{ height: hairline, marginLeft: space.margin + 56 + space.item, backgroundColor: colors.border }} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          stores.problem ? (
            <LoadProblemView what="Stores" problem={stores.problem} onRetry={stores.reload} />
          ) : list ? (
            <Text variant="caption" className="px-margin pt-pause text-center text-[15px] leading-[20px]">
              No stores are open in the Market yet.
            </Text>
          ) : (
            <SkeletonRows count={3} />
          )
        }
        refreshing={stores.loading && list !== undefined}
        onRefresh={stores.reload}
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={contentContainerStyle}
      />
    );
  }

  const list = products.data?.products;
  return (
    <FlatList
      key="discover"
      data={products.problem ? [] : (list ?? [])}
      numColumns={2}
      keyExtractor={(product) => product.id}
      renderItem={({ item }) => <ProductCard product={item} width={tile} />}
      columnWrapperStyle={{ gap: space.item, paddingHorizontal: space.margin }}
      ItemSeparatorComponent={() => <View style={{ height: space.inset }} />}
      ListHeaderComponent={header}
      ListEmptyComponent={
        products.problem ? (
          <LoadProblemView what="The Market" problem={products.problem} onRetry={products.reload} />
        ) : list ? (
          <Text variant="caption" className="px-margin pt-pause text-center text-[15px] leading-[20px]">
            Nothing is on sale yet.
          </Text>
        ) : (
          <SkeletonGrid tile={tile} />
        )
      }
      refreshing={products.loading && list !== undefined}
      onRefresh={products.reload}
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={contentContainerStyle}
    />
  );
}
