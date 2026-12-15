import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { SAFE_ZONE_RADII, SafeZone, toZone, ZONE_COLUMNS } from "@/lib/api-schemas/tracker";
import { loadTrackedTracker } from "@/lib/tracker-access";

export const Route = createFileRoute("/api/public/trackers/$id/zones")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "addSafeZone",
        summary: "Adds a round safe zone to a tracker. Answers 403 while tracking is not on for it.",
        input: z.object({
          id: z.uuid(),
          name: z.string().trim().max(40),
          latitude: z.number().min(-90).max(90),
          longitude: z.number().min(-180).max(180),
          radius: z.number().int(),
        }),
        output: SafeZone,
        handler: async ({ input, supabase, userId }) => {
          if (!(SAFE_ZONE_RADII as readonly number[]).includes(input.radius)) throw apiError(400, "That zone size is not offered");
          await loadTrackedTracker(supabase, userId, input.id);
          const { data, error } = await supabase
            .from("safe_zones")
            .insert({
              tracker_id: input.id,
              name: input.name || "Safe zone",
              center_lat: input.latitude,
              center_lng: input.longitude,
              radius: input.radius,
            })
            .select(ZONE_COLUMNS)
            .single();
          if (error) throw error;
          return toZone(data);
        },
      }),
    ),
  },
});
