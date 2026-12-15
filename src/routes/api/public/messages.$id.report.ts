import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/messages/$id/report")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "reportMessage",
        summary: "Reports a message someone else wrote, for PetKeep's moderators.",
        input: z.object({
          id: z.uuid(),
          reason: z.string().trim().min(1).max(60),
          description: z.string().trim().max(500).optional(),
        }),
        output: z.object({ reported: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          // Only a message the person can read, and not their own, can be reported.
          const { data: message, error: readError } = await supabase.from("messages").select("id, sender_id").eq("id", input.id).maybeSingle();
          if (readError) throw readError;
          if (!message) throw apiError(404, "Message not found");
          if (message.sender_id === userId) throw apiError(400, "You can't report your own message");

          const { data: earlier, error: earlierError } = await supabase
            .from("message_reports")
            .select("id")
            .eq("message_id", input.id)
            .eq("reporter_id", userId)
            .limit(1);
          if (earlierError) throw earlierError;
          if (earlier.length > 0) return { reported: true };

          const { error } = await supabase.from("message_reports").insert({
            message_id: input.id,
            reporter_id: userId,
            reason: input.reason,
            description: input.description || null,
          });
          if (error) throw error;
          return { reported: true };
        },
      }),
    ),
  },
});
