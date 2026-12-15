import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/conversations/$id/read")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "markConversationRead",
        summary: "Marks what the others wrote in a chat as read by the signed-in person.",
        input: z.object({ id: z.uuid() }),
        output: z.object({ marked: z.number() }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase.rpc("mark_conversation_read", { _conversation_id: input.id });
          if (error) throw error;
          return { marked: data ?? 0 };
        },
      }),
    ),
  },
});
