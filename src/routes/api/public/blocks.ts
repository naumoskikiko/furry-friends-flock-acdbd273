import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { PersonSummary, PROFILE_COLUMNS, toPerson } from "@/lib/api-schemas/chat";

export const Route = createFileRoute("/api/public/blocks")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listBlockedPeople",
        summary: "The people the signed-in person has blocked, most recent first.",
        output: z.object({ people: z.array(PersonSummary) }),
        handler: async ({ supabase, userId }) => {
          const { data: blocks, error } = await supabase
            .from("blocked_users")
            .select("blocked_id")
            .eq("blocker_id", userId)
            .order("created_at", { ascending: false })
            .order("id")
            .limit(500);
          if (error) throw error;
          const ids = blocks.map((row) => row.blocked_id);
          if (ids.length === 0) return { people: [] };
          const { data: profiles, error: profileError } = await supabase.from("profiles").select(PROFILE_COLUMNS).in("user_id", ids);
          if (profileError) throw profileError;
          const byId = new Map(profiles.map((profile) => [profile.user_id, profile]));
          return { people: ids.flatMap((id) => (byId.has(id) ? [toPerson(byId.get(id)!)] : [])) };
        },
      }),
      apiPost({
        name: "blockPerson",
        summary: "Blocks someone: their chat and messages stop showing for the signed-in person.",
        input: z.object({ userId: z.uuid() }),
        output: z.object({ blocked: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          if (input.userId === userId) throw apiError(400, "You can't block yourself");
          const { data: earlier, error: earlierError } = await supabase
            .from("blocked_users")
            .select("id")
            .eq("blocker_id", userId)
            .eq("blocked_id", input.userId)
            .limit(1);
          if (earlierError) throw earlierError;
          if (earlier.length > 0) return { blocked: true };
          const { error } = await supabase.from("blocked_users").insert({ blocker_id: userId, blocked_id: input.userId });
          // Two taps at once: the second finds it already blocked.
          if (error && error.code !== "23505") throw error;
          return { blocked: true };
        },
      }),
    ),
  },
});
