import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { Store, STORE_COLUMNS, toStore, type StoreRow } from "@/lib/api-schemas/market";

export const Route = createFileRoute("/api/public/stores/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getStore",
        summary: "One verified store, for its page in the Market.",
        public: true,
        input: z.object({ id: z.uuid() }),
        output: Store,
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("business_profiles")
            .select(STORE_COLUMNS)
            .eq("id", input.id)
            .eq("is_verified", true)
            .eq("is_suspended", false)
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Store not found");
          return toStore(data as StoreRow);
        },
      }),
    ),
  },
});
