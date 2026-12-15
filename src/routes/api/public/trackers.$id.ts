import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiGet, apiHandlers } from "@/lib/api-route";
import { POSITION_COLUMNS, SafeZone, toPosition, toZone, Tracker, TrackerPosition, ZONE_COLUMNS } from "@/lib/api-schemas/tracker";
import { loadTracker } from "@/lib/tracker-access";

export const Route = createFileRoute("/api/public/trackers/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getTracker",
        summary:
          "One tracker of the signed-in person. Its latest position and safe zones come only while tracking is on for it; otherwise position is null and zones is empty.",
        input: z.object({ id: z.uuid() }),
        output: z.object({ tracker: Tracker, position: TrackerPosition.nullable(), zones: z.array(SafeZone) }),
        handler: async ({ input, supabase, userId }) => {
          const tracker = await loadTracker(supabase, userId, input.id);
          if (!tracker.plan.active) return { tracker, position: null, zones: [] };
          const [latest, zones] = await Promise.all([
            supabase
              .from("tracker_locations")
              .select(POSITION_COLUMNS)
              .eq("tracker_id", input.id)
              .order("created_at", { ascending: false })
              .order("id")
              .limit(1),
            supabase.from("safe_zones").select(ZONE_COLUMNS).eq("tracker_id", input.id).order("created_at").order("id").limit(100),
          ]);
          if (latest.error) throw latest.error;
          if (zones.error) throw zones.error;
          const row = latest.data[0];
          return { tracker, position: row ? toPosition(row) : null, zones: zones.data.map(toZone) };
        },
      }),
      apiDelete({
        name: "removeTracker",
        summary: "Removes a tracker of the signed-in person, with its recorded positions and safe zones.",
        input: z.object({ id: z.uuid() }),
        output: z.object({ removed: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase.from("pet_trackers").delete().eq("id", input.id).eq("user_id", userId);
          if (error) throw error;
          return { removed: true };
        },
      }),
    ),
  },
});
