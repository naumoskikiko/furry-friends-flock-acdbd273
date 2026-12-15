import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { likePattern, Place, PLACE_COLUMNS, toPlace, type PlaceRow } from "@/lib/api-schemas/place";

export const Route = createFileRoute("/api/public/places")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listPlaces",
        summary: "Pet-friendly places for Explore, best rated first.",
        public: true,
        input: z.object({
          category: z.string().trim().min(1).max(40).optional(),
          q: z.string().trim().max(80).optional(),
        }),
        output: z.object({ places: z.array(Place) }),
        handler: async ({ input, supabase }) => {
          let query = supabase.from("places").select(PLACE_COLUMNS);
          if (input.category) query = query.eq("category", input.category);
          if (input.q) query = query.ilike("name", likePattern(input.q));
          const { data, error } = await query
            .order("rating", { ascending: false, nullsFirst: false })
            .order("name")
            .order("id")
            .limit(100);
          if (error) throw error;
          return { places: (data as PlaceRow[]).map(toPlace) };
        },
      }),
    ),
  },
});
