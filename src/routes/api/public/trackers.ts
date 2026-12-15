import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { toTracker, Tracker, TRACKER_COLUMNS } from "@/lib/api-schemas/tracker";
import { loadPlans } from "@/lib/tracker-access";

export const Route = createFileRoute("/api/public/trackers")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listTrackers",
        summary: "The signed-in person's pet trackers, newest first, each with whether tracking is on for it.",
        output: z.object({ trackers: z.array(Tracker) }),
        handler: async ({ supabase, userId }) => {
          const [found, planFor] = await Promise.all([
            supabase
              .from("pet_trackers")
              .select(TRACKER_COLUMNS)
              .eq("user_id", userId)
              .order("created_at", { ascending: false })
              .order("id")
              .limit(200),
            loadPlans(supabase, userId),
          ]);
          if (found.error) throw found.error;
          return { trackers: found.data.map((row) => toTracker(row, planFor(row.id))) };
        },
      }),
      apiPost({
        name: "addTracker",
        summary: "Registers a tracker by the code printed on it. A code already registered answers 409.",
        input: z.object({
          petName: z.string().trim().min(1).max(60),
          deviceId: z.string().trim().min(3).max(64),
          breed: z.string().trim().max(60).optional(),
        }),
        output: Tracker,
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("pet_trackers")
            .insert({ user_id: userId, pet_name: input.petName, tracker_device_id: input.deviceId, breed: input.breed ?? "" })
            .select(TRACKER_COLUMNS)
            .single();
          if (error) throw error;
          const planFor = await loadPlans(supabase, userId);
          return toTracker(data, planFor(data.id));
        },
      }),
    ),
  },
});
