import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { Product, PRODUCT_COLUMNS, toProduct, type ProductRow } from "@/lib/api-schemas/market";

export const Route = createFileRoute("/api/public/products/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getProduct",
        summary: "One product on sale, with its extra photos.",
        public: true,
        input: z.object({ id: z.uuid() }),
        output: z.object({ product: Product, photos: z.array(z.string()) }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("products")
            .select(PRODUCT_COLUMNS)
            .eq("id", input.id)
            .eq("is_active", true)
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Product not found");
          const row = data as ProductRow;
          const store = await supabase
            .from("business_profiles")
            .select("business_name")
            .eq("id", row.business_id)
            .eq("is_verified", true)
            .eq("is_suspended", false)
            .maybeSingle();
          if (store.error) throw store.error;
          if (!store.data) throw apiError(404, "Product not found");
          const images = await supabase
            .from("product_images")
            .select("image_url, display_order")
            .eq("product_id", row.id)
            .order("display_order")
            .limit(12);
          if (images.error) throw images.error;
          const product = toProduct(row, store.data.business_name.trim());
          const photos = [product.imageUrl, ...images.data.map((image) => image.image_url)].filter(
            (url, index, all): url is string => !!url && all.indexOf(url) === index,
          );
          return { product, photos };
        },
      }),
    ),
  },
});
