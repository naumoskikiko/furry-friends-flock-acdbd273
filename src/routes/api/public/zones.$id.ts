import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers, apiPatch } from "@/lib/api-route";
import { SafeZone } from "@/lib/api-schemas/tracker";
import { updateTrackedZone } from "@/lib/tracker-access";

export const Route = createFileRoute("/api/public/zones/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "updateSafeZone",
        summary: "Turns one of the signed-in person's safe zones on or off.",
        input: z.object({ id: z.uuid(), active: z.boolean() }),
        output: SafeZone,
        handler: async ({ input, supabase, userId }) => updateTrackedZone(supabase, userId, input.id, input.active),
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
