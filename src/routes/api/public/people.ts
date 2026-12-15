import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { PersonSummary, PROFILE_COLUMNS, toPerson, type ProfileRow } from "@/lib/api-schemas/chat";
import { likePattern } from "@/lib/api-schemas/place";

export const Route = createFileRoute("/api/public/people")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "searchPeople",
        summary: "People on PetKeep whose name or username holds the typed text, to start a chat with.",
        input: z.object({ q: z.string().trim().min(2).max(60) }),
        output: z.object({ people: z.array(PersonSummary) }),
        handler: async ({ input, supabase, userId }) => {
          const pattern = likePattern(input.q.replace(/^@/, ""));
          const [byName, byUsername, blocks] = await Promise.all([
            supabase.from("profiles").select(PROFILE_COLUMNS).ilike("full_name", pattern).neq("user_id", userId).order("full_name").order("user_id").limit(20),
            supabase.from("profiles").select(PROFILE_COLUMNS).ilike("username", pattern).neq("user_id", userId).order("username").order("user_id").limit(20),
            supabase.from("blocked_users").select("blocked_id").eq("blocker_id", userId),
          ]);
          if (byName.error) throw byName.error;
          if (byUsername.error) throw byUsername.error;
          if (blocks.error) throw blocks.error;
          const blocked = new Set(blocks.data.map((row) => row.blocked_id));
          const found = new Map<string, ProfileRow>();
          for (const profile of [...byUsername.data, ...byName.data]) {
            if (!blocked.has(profile.user_id)) found.set(profile.user_id, profile);
          }
          return { people: [...found.values()].slice(0, 20).map(toPerson) };
        },
      }),
    ),
  },
});
