import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiHandlers, apiPatch } from "@/lib/api-route";
import { SafeZone, toZone, ZONE_COLUMNS } from "@/lib/api-schemas/tracker";

export const Route = createFileRoute("/api/public/zones/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "updateSafeZone",
        summary: "Turns one of the signed-in person's safe zones on or off.",
        input: z.object({ id: z.uuid(), active: z.boolean() }),
        output: SafeZone,
        handler: async ({ input, supabase }) => {
          // Row-level security lets a person reach only the zones of their own trackers.
          const { data, error } = await supabase
            .from("safe_zones")
            .update({ is_active: input.active })
            .eq("id", input.id)
            .select(ZONE_COLUMNS)
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Safe zone not found");
          return toZone(data);
        },
      }),
      apiDelete({
        name: "removeSafeZone",
        summary: "Removes one of the signed-in person's safe zones.",
        input: z.object({ id: z.uuid() }),
        output: z.object({ removed: z.boolean() }),
        handler: async ({ input, supabase }) => {
          const { error } = await supabase.from("safe_zones").delete().eq("id", input.id);
          if (error) throw error;
          return { removed: true };
        },
      }),
    ),
  },
});
