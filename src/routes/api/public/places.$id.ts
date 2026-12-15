import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { Place, PLACE_COLUMNS, toPlace, type PlaceRow } from "@/lib/api-schemas/place";

export const Route = createFileRoute("/api/public/places/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getPlace",
        summary: "One place, for its page in Explore.",
        public: true,
        input: z.object({ id: z.uuid() }),
        output: Place,
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase.from("places").select(PLACE_COLUMNS).eq("id", input.id).maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Place not found");
          return toPlace(data as PlaceRow);
        },
      }),
    ),
  },
});
