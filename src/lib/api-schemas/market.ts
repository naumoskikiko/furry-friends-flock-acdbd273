import { z } from "zod/v4";

export const Store = z.object({
  id: z.uuid(),
  name: z.string(),
  category: z.string(),
  location: z.string().nullable(),
  description: z.string().nullable(),
  logoUrl: z.string().nullable(),
  bannerUrl: z.string().nullable(),
  // Null while the store has no reviews.
  rating: z.number().nullable(),
  reviews: z.number(),
  deliveryAvailable: z.boolean(),
  // In MKD.
  deliveryFee: z.number(),
  pickupAvailable: z.boolean(),
});

export const Product = z.object({
  id: z.uuid(),
  name: z.string(),
  description: z.string().nullable(),
  category: z.string(),
  // In MKD.
  price: z.number(),
  imageUrl: z.string().nullable(),
  // Units left; null when the store does not count stock.
  stock: z.number().nullable(),
  storeId: z.uuid(),
  storeName: z.string(),
});

export const STORE_COLUMNS =
  "id, business_name, category, location, description, logo_url, banner_url, avg_rating, total_reviews, delivery_available, delivery_fee, pickup_available";

export type StoreRow = {
  id: string;
  business_name: string;
  category: string;
  location: string | null;
  description: string | null;
  logo_url: string | null;
  banner_url: string | null;
  avg_rating: number;
  total_reviews: number;
  delivery_available: boolean;
  delivery_fee: number;
  pickup_available: boolean;
};

export const PRODUCT_COLUMNS = "id, name, description, category, price, image_url, stock, business_id";

export type ProductRow = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  price: number;
  image_url: string | null;
  stock: number | null;
  business_id: string;
};

const text = (value: string | null) => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};

export function toStore(row: StoreRow): z.input<typeof Store> {
  const reviews = Number(row.total_reviews);
  return {
    id: row.id,
    name: row.business_name.trim(),
    category: row.category,
    location: text(row.location),
    description: text(row.description),
    logoUrl: text(row.logo_url),
    bannerUrl: text(row.banner_url),
    rating: reviews > 0 ? Number(row.avg_rating) : null,
    reviews,
    deliveryAvailable: row.delivery_available,
    deliveryFee: Number(row.delivery_fee),
    pickupAvailable: row.pickup_available,
  };
}

export function toProduct(row: ProductRow, storeName: string): z.input<typeof Product> {
  return {
    id: row.id,
    name: row.name.trim(),
    description: text(row.description),
    category: row.category,
    price: Number(row.price),
    imageUrl: text(row.image_url),
    stock: row.stock == null ? null : Number(row.stock),
    storeId: row.business_id,
    storeName,
  };
}
