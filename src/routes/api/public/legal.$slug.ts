import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { CURRENT_TERMS_VERSION, legalPages } from "@/data/legalContent";
import { apiError, apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/legal/$slug")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getLegalDocument",
        summary: "One of PetKeep's legal texts: terms, privacy, cookies or guidelines.",
        public: true,
        input: z.object({ slug: z.string().trim().min(1).max(40) }),
        output: z.object({ title: z.string(), content: z.string(), version: z.string() }),
        handler: ({ input }) => {
          const page = Object.hasOwn(legalPages, input.slug) ? legalPages[input.slug as keyof typeof legalPages] : undefined;
          if (!page) throw apiError(404, "Document not found");
          return { title: page.title, content: page.content, version: CURRENT_TERMS_VERSION };
        },
      }),
    ),
  },
});
