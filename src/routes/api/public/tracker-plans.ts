import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { TRACKER_PLAN_OFFERS, TrackerPlanOffer } from "@/lib/api-schemas/tracker";

export const Route = createFileRoute("/api/public/tracker-plans")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listTrackerPlans",
        summary: "The plans that turn tracking on for one tracker, cheapest first.",
        output: z.object({ plans: z.array(TrackerPlanOffer) }),
        handler: async () => ({ plans: TRACKER_PLAN_OFFERS }),
      }),
    ),
  },
});
