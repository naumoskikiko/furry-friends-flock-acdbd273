import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { POSITION_COLUMNS, toPosition, TrackerPosition } from "@/lib/api-schemas/tracker";
import { loadTrackedTracker } from "@/lib/tracker-access";

const MOST = 1000;

export const Route = createFileRoute("/api/public/trackers/$id/positions")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listTrackerPositions",
        summary:
          "Where a tracker has been over the last `hours`, oldest first: at most the 1000 most recent positions. Answers 403 while tracking is not on for it.",
        input: z.object({ id: z.uuid(), hours: z.number().int().min(1).max(720) }),
        output: z.object({ positions: z.array(TrackerPosition) }),
        handler: async ({ input, supabase, userId }) => {
          await loadTrackedTracker(supabase, userId, input.id);
          const since = new Date(Date.now() - input.hours * 3600 * 1000).toISOString();
          const { data, error } = await supabase
            .from("tracker_locations")
            .select(POSITION_COLUMNS)
            .eq("tracker_id", input.id)
            .gte("created_at", since)
            .order("created_at", { ascending: false })
            .order("id")
            .limit(MOST);
          if (error) throw error;
          return { positions: data.reverse().map(toPosition) };
        },
      }),
      apiPost({
        name: "recordTrackerPosition",
        summary:
          "Saves a position the phone just received from the tracker over Bluetooth. Answers 403 while tracking is not on for it.",
        input: z.object({
          id: z.uuid(),
          latitude: z.number().min(-90).max(90),
          longitude: z.number().min(-180).max(180),
          // Percent, when the tracker reported it.
          battery: z.number().int().min(1).max(100).optional(),
        }),
        output: TrackerPosition,
        handler: async ({ input, supabase, userId }) => {
          await loadTrackedTracker(supabase, userId, input.id);
          const { data, error } = await supabase
            .from("tracker_locations")
            .insert({ tracker_id: input.id, latitude: input.latitude, longitude: input.longitude, battery_level: input.battery ?? 0 })
            .select(POSITION_COLUMNS)
            .single();
          if (error) throw error;
          return toPosition(data);
        },
      }),
    ),
  },
});
