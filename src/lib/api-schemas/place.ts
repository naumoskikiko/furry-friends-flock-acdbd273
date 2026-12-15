import { z } from "zod/v4";

export const Place = z.object({
  id: z.uuid(),
  name: z.string(),
  // The place's kind as stored: "vet", "pet-shop", "park", "cafe", "grooming" and any kind added later.
  category: z.string(),
  address: z.string().nullable(),
  description: z.string().nullable(),
  imageUrl: z.string().nullable(),
  openingHours: z.string().nullable(),
  phone: z.string().nullable(),
  website: z.string().nullable(),
  // Null while nobody has rated the place.
  rating: z.number().nullable(),
  latitude: z.number(),
  longitude: z.number(),
});

export const PLACE_COLUMNS =
  "id, name, category, address, description, image_url, opening_hours, phone, website, rating, latitude, longitude";

export type PlaceRow = {
  id: string;
  name: string;
  category: string;
  address: string | null;
  description: string | null;
  image_url: string | null;
  opening_hours: string | null;
  phone: string | null;
  website: string | null;
  rating: number | null;
  latitude: number;
  longitude: number;
};

const text = (value: string | null) => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};

export function toPlace(row: PlaceRow): z.input<typeof Place> {
  const rating = row.rating == null ? null : Number(row.rating);
  return {
    id: row.id,
    name: row.name.trim(),
    category: row.category,
    address: text(row.address),
    description: text(row.description),
    imageUrl: text(row.image_url),
    openingHours: text(row.opening_hours),
    phone: text(row.phone),
    website: text(row.website),
    rating: rating && rating > 0 ? rating : null,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
  };
}

/** Escapes the wildcards of a LIKE pattern so typed text matches literally. */
export function likePattern(query: string): string {
  return `%${query.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}
