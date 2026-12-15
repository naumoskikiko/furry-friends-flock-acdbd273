import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { displayName, Message, MESSAGE_COLUMNS, PROFILE_COLUMNS, toMessage, type MessageRow } from "@/lib/api-schemas/chat";

const PAGE = 40;

// The cursor is the last row's own timestamp, kept to the microsecond, and its id.
function readCursor(value: string): { at: string; id: string } {
  const [at = "", id = ""] = value.split("|");
  if (!/^\d{4}-\d{2}-\d{2}T[\d:.]+(Z|[+-]\d{2}:\d{2})$/.test(at) || !z.uuid().safeParse(id).success) throw apiError(400, "Invalid page marker");
  return { at, id };
}

export const Route = createFileRoute("/api/public/conversations/$id/messages")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMessages",
        summary: "One chat with a page of its messages, newest first. Pass the oldest one received to get the page before it.",
        input: z.object({
          id: z.uuid(),
          // The `older` value of the page received before; leave out for the newest page.
          before: z.string().max(120).optional(),
        }),
        output: z.object({
          conversation: z.object({
            id: z.uuid(),
            isGroup: z.boolean(),
            title: z.string(),
            avatarUrl: z.string().nullable(),
            otherUserId: z.uuid().nullable(),
            memberCount: z.number(),
            // True when the signed-in person blocked the other person of a chat between two.
            blocked: z.boolean(),
          }),
          messages: z.array(Message),
          // Send back as `before` for the page of older messages; null when there are none.
          older: z.string().nullable(),
        }),
        handler: async ({ input, supabase, userId }) => {
          const cursor = input.before ? readCursor(input.before) : null;
          const [conversation, members, blocks] = await Promise.all([
            supabase.from("conversations").select("id, is_group, group_name, group_image_url").eq("id", input.id).maybeSingle(),
            supabase.from("conversation_participants").select("user_id").eq("conversation_id", input.id).limit(1000),
            supabase.from("blocked_users").select("blocked_id").eq("blocker_id", userId),
          ]);
          if (conversation.error) throw conversation.error;
          if (members.error) throw members.error;
          if (blocks.error) throw blocks.error;
          // Row-level security hides a chat from anyone who is not in it.
          if (!conversation.data || !members.data.some((member) => member.user_id === userId)) throw apiError(404, "Chat not found");

          const memberIds = members.data.map((member) => member.user_id);
          const blocked = new Set(blocks.data.map((row) => row.blocked_id));

          let query = supabase.from("messages").select(MESSAGE_COLUMNS).eq("conversation_id", input.id).is("deleted_at", null);
          if (cursor) {
            // Both parts were checked by readCursor, so they are safe inside the filter text.
            query = query.or(`created_at.lt."${cursor.at}",and(created_at.eq."${cursor.at}",id.lt.${cursor.id})`);
          }
          const page = await query.order("created_at", { ascending: false }).order("id", { ascending: false }).limit(PAGE + 1);
          if (page.error) throw page.error;
          const fetched = (page.data as MessageRow[]).slice(0, PAGE);
          const last = fetched[fetched.length - 1];

          const [profiles, removed] = await Promise.all([
            supabase.from("profiles").select(PROFILE_COLUMNS).in("user_id", memberIds.slice(0, 200)),
            fetched.length > 0
              ? supabase
                  .from("deleted_messages")
                  .select("message_id")
                  .eq("user_id", userId)
                  .in(
                    "message_id",
                    fetched.map((row) => row.id),
                  )
              : Promise.resolve({ data: [] as { message_id: string }[], error: null }),
          ]);
          if (profiles.error) throw profiles.error;
          if (removed.error) throw removed.error;
          const names = new Map(profiles.data.map((profile) => [profile.user_id, displayName(profile)]));
          const hidden = new Set(removed.data.map((row) => row.message_id));

          const isGroup = conversation.data.is_group;
          const otherId = isGroup ? null : (memberIds.find((id) => id !== userId) ?? null);
          const other = otherId ? profiles.data.find((profile) => profile.user_id === otherId) : undefined;

          return {
            conversation: {
              id: conversation.data.id,
              isGroup,
              title: isGroup ? conversation.data.group_name?.trim() || "Group" : displayName(other),
              avatarUrl: (isGroup ? conversation.data.group_image_url : other?.avatar_url)?.trim() || null,
              otherUserId: otherId,
              memberCount: memberIds.length,
              blocked: otherId != null && blocked.has(otherId),
            },
            // Someone the person blocked is not heard from, in a group either.
            messages: fetched.filter((row) => !hidden.has(row.id) && !blocked.has(row.sender_id)).map((row) => toMessage(row, userId, names)),
            older: page.data.length > PAGE && last ? `${last.created_at}|${last.id}` : null,
          };
        },
      }),
      apiPost({
        name: "sendMessage",
        summary: "Sends words to a chat the signed-in person is in.",
        input: z.object({
          id: z.uuid(),
          text: z.string().trim().min(1).max(4000),
          clientTempId: z.string().min(1).max(64),
        }),
        output: Message,
        handler: async ({ input, supabase, userId }) => {
          // A phone that never got the answer sends the same message again: it is saved once.
          const earlier = await supabase
            .from("messages")
            .select(MESSAGE_COLUMNS)
            .eq("conversation_id", input.id)
            .eq("sender_id", userId)
            .eq("metadata->>client_temp_id", input.clientTempId)
            .order("created_at")
            .limit(1);
          if (earlier.error) throw earlier.error;
          const saved = earlier.data[0];
          if (saved) return toMessage(saved as MessageRow, userId, new Map());

          const { data, error } = await supabase
            .from("messages")
            .insert({
              conversation_id: input.id,
              sender_id: userId,
              message_text: input.text,
              message_type: "text",
              metadata: { client_temp_id: input.clientTempId },
            })
            .select(MESSAGE_COLUMNS)
            .single();
          if (error) throw error;
          return toMessage(data as MessageRow, userId, new Map());
        },
      }),
    ),
  },
});
