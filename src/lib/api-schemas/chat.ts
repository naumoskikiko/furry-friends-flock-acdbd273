import { z } from "zod/v4";

export const PersonSummary = z.object({
  userId: z.uuid(),
  name: z.string(),
  username: z.string().nullable(),
  avatarUrl: z.string().nullable(),
});

export const Conversation = z.object({
  id: z.uuid(),
  isGroup: z.boolean(),
  // The other person's name, or the group's.
  title: z.string(),
  avatarUrl: z.string().nullable(),
  // The other person in a chat between two; null in a group.
  otherUserId: z.uuid().nullable(),
  memberCount: z.number(),
  pinned: z.boolean(),
  muted: z.boolean(),
  // Null while nothing has been written yet.
  lastMessage: z
    .object({
      // Ready to show: the words, or what was shared ("Shared a post").
      preview: z.string(),
      at: z.iso.datetime({ offset: true }),
      mine: z.boolean(),
    })
    .nullable(),
  unreadCount: z.number(),
});

export const Message = z.object({
  id: z.uuid(),
  senderId: z.uuid(),
  senderName: z.string(),
  mine: z.boolean(),
  // The kind as stored: "text", "system", "post_share", "booking_request" and any kind added later.
  kind: z.string(),
  // What the person wrote; empty when the message only carries something shared.
  text: z.string(),
  // What was shared, in words ("Shared a post"); null for plain words.
  label: z.string().nullable(),
  imageUrl: z.string().nullable(),
  createdAt: z.iso.datetime({ offset: true }),
  edited: z.boolean(),
  // True once someone else in the chat has opened it.
  seen: z.boolean(),
  // The id the sending phone gave it, so the phone can match its own copy.
  clientTempId: z.string().nullable(),
});

export const MESSAGE_COLUMNS = "id, sender_id, message_text, message_type, metadata, created_at, edited_at, is_read";

export type MessageRow = {
  id: string;
  sender_id: string;
  message_text: string;
  message_type: string;
  metadata: unknown;
  created_at: string;
  edited_at: string | null;
  is_read: boolean;
};

const KIND_LABELS: Record<string, string> = {
  post_share: "Shared a post",
  story_share: "Shared a story",
  story_reply: "Replied to a story",
  blog_share: "Shared an article",
  product_share: "Shared a product",
  pet_match_share: "Shared a PetMatch profile",
  booking_request: "Booking request",
  appointment: "Appointment",
  voice: "Voice message",
  image: "Photo",
  video: "Video",
};

/** What a message carries besides words, in words; null for plain words and notices. */
export function labelOf(kind: string): string | null {
  if (kind === "text" || kind === "system") return null;
  return KIND_LABELS[kind] ?? "Shared something";
}

/** One line for the chat list. */
export function previewOf(kind: string, text: string): string {
  const words = text.trim().replace(/\s+/g, " ");
  const label = labelOf(kind);
  if (!label) return words;
  return words && kind === "story_reply" ? `${label}: ${words}` : label;
}

function metadataString(metadata: unknown, keys: string[]): string | null {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return null;
  const record = metadata as Record<string, unknown>;
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value;
  }
  return null;
}

/** Postgres writes "+00:00" with microseconds; the phone gets a plain ISO instant. */
export function toInstant(value: string): string {
  return new Date(value).toISOString();
}

export function toMessage(row: MessageRow, me: string, names: Map<string, string>): z.input<typeof Message> {
  const image = metadataString(row.metadata, ["image_url", "media_url"]);
  return {
    id: row.id,
    senderId: row.sender_id,
    senderName: names.get(row.sender_id) ?? "PetKeep member",
    mine: row.sender_id === me,
    kind: row.message_type,
    text: row.message_text.trim(),
    label: labelOf(row.message_type),
    imageUrl: image && image.startsWith("https://") ? image : null,
    createdAt: toInstant(row.created_at),
    edited: row.edited_at != null,
    seen: row.is_read,
    clientTempId: metadataString(row.metadata, ["client_temp_id"]),
  };
}

export type ProfileRow = { user_id: string; full_name: string | null; username: string | null; avatar_url: string | null };
export const PROFILE_COLUMNS = "user_id, full_name, username, avatar_url";

export function displayName(row: Pick<ProfileRow, "full_name" | "username"> | undefined): string {
  return row?.full_name?.trim() || row?.username?.trim() || "PetKeep member";
}

export function toPerson(row: ProfileRow): z.input<typeof PersonSummary> {
  return {
    userId: row.user_id,
    name: displayName(row),
    username: row.username?.trim() || null,
    avatarUrl: row.avatar_url?.trim() || null,
  };
}
