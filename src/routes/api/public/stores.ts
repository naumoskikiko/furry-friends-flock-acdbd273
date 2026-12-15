import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { Store, STORE_COLUMNS, toStore, type StoreRow } from "@/lib/api-schemas/market";

export const Route = createFileRoute("/api/public/stores")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listStores",
        summary: "Verified stores in the Market.",
        public: true,
        output: z.object({ stores: z.array(Store) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("business_profiles")
            .select(STORE_COLUMNS)
            .eq("is_verified", true)
            .eq("is_suspended", false)
            .order("avg_rating", { ascending: false })
            .order("business_name")
            .order("id")
            .limit(100);
          if (error) throw error;
          return { stores: (data as StoreRow[]).map(toStore) };
        },
      }),
    ),
  },
});
