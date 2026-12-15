import { z } from "zod/v4";

/** A post as a search result: its picture, or its words when it has none. */
export const PostResult = z.object({
  id: z.uuid(),
  imageUrl: z.string().nullable(),
  caption: z.string().nullable(),
});

export const POST_RESULT_COLUMNS = "id, image_url, caption";

export type PostResultRow = { id: string; image_url: string | null; caption: string | null };

export function toPostResult(row: PostResultRow): z.input<typeof PostResult> {
  return { id: row.id, imageUrl: row.image_url?.trim() || null, caption: row.caption?.trim() || null };
}
