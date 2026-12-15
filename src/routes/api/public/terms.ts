import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { CURRENT_TERMS_VERSION } from "@/data/legalContent";
import { apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/terms")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "acceptTerms",
        summary: "Records that the signed-in person agreed to the current terms.",
        output: z.object({ accepted: z.boolean() }),
        handler: async ({ supabase, userId }) => {
          const { data: earlier, error: earlierError } = await supabase
            .from("terms_acceptance")
            .select("id")
            .eq("user_id", userId)
            .eq("terms_version", CURRENT_TERMS_VERSION)
            .limit(1);
          if (earlierError) throw earlierError;
          if (earlier.length > 0) return { accepted: true };
          const { error } = await supabase.from("terms_acceptance").insert({ user_id: userId, terms_version: CURRENT_TERMS_VERSION });
          if (error) throw error;
          return { accepted: true };
        },
      }),
    ),
  },
});
