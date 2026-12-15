import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { Product, PRODUCT_COLUMNS, toProduct, type ProductRow } from "@/lib/api-schemas/market";

export const Route = createFileRoute("/api/public/products")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listProducts",
        summary: "Products on sale, featured first; one store's products when storeId is given.",
        public: true,
        input: z.object({ storeId: z.uuid().optional() }),
        output: z.object({ products: z.array(Product) }),
        handler: async ({ input, supabase }) => {
          let query = supabase.from("products").select(PRODUCT_COLUMNS).eq("is_active", true);
          if (input.storeId) query = query.eq("business_id", input.storeId);
          const { data, error } = await query
            .order("is_featured", { ascending: false })
            .order("created_at", { ascending: false })
            .order("id")
            .limit(60);
          if (error) throw error;
          const rows = data as ProductRow[];
          const storeIds = [...new Set(rows.map((row) => row.business_id))];
          const names = new Map<string, string>();
          if (storeIds.length > 0) {
            const stores = await supabase
              .from("business_profiles")
              .select("id, business_name")
              .in("id", storeIds)
              .eq("is_verified", true)
              .eq("is_suspended", false);
            if (stores.error) throw stores.error;
            for (const store of stores.data) names.set(store.id, store.business_name.trim());
          }
          // A product whose store is not on sale to the public is left out.
          return {
            products: rows.flatMap((row) => {
              const storeName = names.get(row.business_id);
              return storeName === undefined ? [] : [toProduct(row, storeName)];
            }),
          };
        },
      }),
    ),
  },
});
