import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { likePattern } from "@/lib/api-schemas/place";
import { POST_RESULT_COLUMNS, PostResult, toPostResult, type PostResultRow } from "@/lib/api-schemas/post";

export const Route = createFileRoute("/api/public/posts")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "searchPosts",
        summary: "Posts the caller may see whose caption holds the typed text, newest first, for Explore's search.",
        input: z.object({ q: z.string().trim().min(1).max(80) }),
        output: z.object({ posts: z.array(PostResult) }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("posts")
            .select(POST_RESULT_COLUMNS)
            .ilike("caption", likePattern(input.q.replace(/^@/, "")))
            .order("created_at", { ascending: false })
            .order("id")
            .limit(50);
          if (error) throw error;
          return { posts: (data as PostResultRow[]).map(toPostResult) };
        },
      }),
    ),
  },
});
