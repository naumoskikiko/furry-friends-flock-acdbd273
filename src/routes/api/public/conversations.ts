import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { Conversation, displayName, previewOf, PROFILE_COLUMNS, toInstant, type ProfileRow } from "@/lib/api-schemas/chat";

export const Route = createFileRoute("/api/public/conversations")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listConversations",
        summary: "The signed-in person's chats: pinned first, then the most recent.",
        output: z.object({ conversations: z.array(Conversation) }),
        handler: async ({ supabase, userId }) => {
          const { data: rows, error } = await supabase.rpc("list_my_conversations", { _limit: 100 });
          if (error) throw error;
          const ids = rows.map((row) => row.id);
          if (ids.length === 0) return { conversations: [] };

          const [members, blocks] = await Promise.all([
            supabase.from("conversation_participants").select("conversation_id, user_id").in("conversation_id", ids).limit(5000),
            supabase.from("blocked_users").select("blocked_id").eq("blocker_id", userId),
          ]);
          if (members.error) throw members.error;
          if (blocks.error) throw blocks.error;
          const blocked = new Set(blocks.data.map((row) => row.blocked_id));

          const others = new Map<string, string[]>();
          for (const member of members.data) {
            if (member.user_id === userId) continue;
            const list = others.get(member.conversation_id) ?? [];
            list.push(member.user_id);
            others.set(member.conversation_id, list);
          }

          // Only chats between two need the other person's profile.
          const profileIds = [...new Set(rows.filter((row) => !row.is_group).flatMap((row) => others.get(row.id)?.slice(0, 1) ?? []))];
          const profiles = new Map<string, ProfileRow>();
          if (profileIds.length > 0) {
            const { data, error: profileError } = await supabase.from("profiles").select(PROFILE_COLUMNS).in("user_id", profileIds);
            if (profileError) throw profileError;
            for (const profile of data) profiles.set(profile.user_id, profile);
          }

          const conversations = rows.flatMap((row) => {
            const otherIds = others.get(row.id) ?? [];
            const otherId = row.is_group ? null : (otherIds[0] ?? null);
            const profile = otherId ? profiles.get(otherId) : undefined;
            if (!row.is_group) {
              // A chat whose other person left, was removed or is blocked is not listed.
              if (!otherId || !profile || blocked.has(otherId)) return [];
            }
            return [
              {
                id: row.id,
                isGroup: row.is_group,
                title: row.is_group ? row.group_name?.trim() || "Group" : displayName(profile),
                avatarUrl: (row.is_group ? row.group_image_url : profile?.avatar_url)?.trim() || null,
                otherUserId: otherId,
                memberCount: otherIds.length + 1,
                pinned: row.is_pinned,
                muted: row.is_muted,
                lastMessage:
                  row.last_message_id && row.last_message_at
                    ? {
                        preview: previewOf(row.last_message_type ?? "text", row.last_message_text ?? ""),
                        at: toInstant(row.last_message_at),
                        mine: row.last_message_sender_id === userId,
                      }
                    : null,
                unreadCount: row.unread_count ?? 0,
              },
            ];
          });
          return { conversations };
        },
      }),
      apiPost({
        name: "startConversation",
        summary: "Opens the chat with one person, creating it when there is none yet.",
        input: z.object({ userId: z.uuid() }),
        output: z.object({ conversationId: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          if (input.userId === userId) throw apiError(400, "You can't chat with yourself");
          const [person, block] = await Promise.all([
            supabase.from("profiles").select("user_id").eq("user_id", input.userId).maybeSingle(),
            supabase.from("blocked_users").select("id").eq("blocker_id", userId).eq("blocked_id", input.userId).maybeSingle(),
          ]);
          if (person.error) throw person.error;
          if (block.error) throw block.error;
          if (!person.data) throw apiError(404, "Person not found");
          if (block.data) throw apiError(409, "You blocked this person");
          const { data, error } = await supabase.rpc("create_conversation_with_participant", { _other_user_id: input.userId });
          if (error) throw error;
          return { conversationId: data };
        },
      }),
    ),
  },
});
