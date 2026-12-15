import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { CURRENT_TERMS_VERSION } from "@/data/legalContent";
import { apiDelete, apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { displayName, PROFILE_COLUMNS } from "@/lib/api-schemas/chat";

export const Route = createFileRoute("/api/public/me")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMe",
        summary: "The signed-in person's own account.",
        output: z.object({
          userId: z.uuid(),
          name: z.string(),
          username: z.string().nullable(),
          avatarUrl: z.string().nullable(),
          // An account with two-step sign-in is asked for its code on the web; the phone has no screen for it yet.
          twoFactorEnabled: z.boolean(),
          // True once the person agreed to the current terms.
          termsAccepted: z.boolean(),
        }),
        handler: async ({ supabase, userId }) => {
          const [profile, settings, terms] = await Promise.all([
            supabase.from("profiles").select(PROFILE_COLUMNS).eq("user_id", userId).maybeSingle(),
            supabase.from("user_settings").select("two_factor_enabled").eq("user_id", userId).maybeSingle(),
            supabase.from("terms_acceptance").select("id").eq("user_id", userId).eq("terms_version", CURRENT_TERMS_VERSION).limit(1),
          ]);
          if (profile.error) throw profile.error;
          if (settings.error) throw settings.error;
          if (terms.error) throw terms.error;
          return {
            userId,
            name: displayName(profile.data ?? undefined),
            username: profile.data?.username?.trim() || null,
            avatarUrl: profile.data?.avatar_url?.trim() || null,
            twoFactorEnabled: settings.data?.two_factor_enabled === true,
            termsAccepted: terms.data.length > 0,
          };
        },
      }),
      apiDelete({
        name: "deleteAccount",
        summary: "Deletes the signed-in person's account and everything they made, for good.",
        output: z.object({ deleted: z.boolean() }),
        handler: async ({ request }) => {
          const url = process.env["SUPABASE_URL"];
          const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
          const authorization = request.headers.get("Authorization");
          if (!url || !key || !authorization) throw new Error("deleteAccount: backend address or caller token missing");
          // The same backend function the web app uses: it removes the person's data, then the account itself.
          const response = await fetch(`${url}/functions/v1/delete-account`, {
            method: "POST",
            headers: { Authorization: authorization, apikey: key, "Content-Type": "application/json" },
            body: "{}",
          });
          if (!response.ok) {
            console.error("[api] deleteAccount: delete-account answered", response.status, await response.text());
            throw apiError(409, "The account could not be deleted");
          }
          return { deleted: true };
        },
      }),
    ),
  },
});
