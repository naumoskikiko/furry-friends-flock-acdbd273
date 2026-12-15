// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

export interface GetPlaceInput {
  id: string;
}
export interface GetPlaceOutput {
  id: string;
  name: string;
  category: string;
  address: string | null;
  description: string | null;
  imageUrl: string | null;
  openingHours: string | null;
  phone: string | null;
  website: string | null;
  rating: number | null;
  latitude: number;
  longitude: number;
}
/** One place, for its page in Explore. */
export function getPlace(input: GetPlaceInput): Promise<GetPlaceOutput> {
  const { id, ...rest } = input;
  return api.get<GetPlaceOutput>(`/api/public/places/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetProductInput {
  id: string;
}
export interface GetProductOutput {
  product: {
    id: string;
    name: string;
    description: string | null;
    category: string;
    price: number;
    imageUrl: string | null;
    stock: number | null;
    storeId: string;
    storeName: string;
  };
  photos: string[];
}
/** One product on sale, with its extra photos. */
export function getProduct(input: GetProductInput): Promise<GetProductOutput> {
  const { id, ...rest } = input;
  return api.get<GetProductOutput>(`/api/public/products/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetStoreInput {
  id: string;
}
export interface GetStoreOutput {
  id: string;
  name: string;
  category: string;
  location: string | null;
  description: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  rating: number | null;
  reviews: number;
  deliveryAvailable: boolean;
  deliveryFee: number;
  pickupAvailable: boolean;
}
/** One verified store, for its page in the Market. */
export function getStore(input: GetStoreInput): Promise<GetStoreOutput> {
  const { id, ...rest } = input;
  return api.get<GetStoreOutput>(`/api/public/stores/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface ListPlacesInput {
  category?: string;
  q?: string;
}
export interface ListPlacesOutput {
  places: {
    id: string;
    name: string;
    category: string;
    address: string | null;
    description: string | null;
    imageUrl: string | null;
    openingHours: string | null;
    phone: string | null;
    website: string | null;
    rating: number | null;
    latitude: number;
    longitude: number;
  }[];
}
/** Pet-friendly places for Explore, best rated first. */
export function listPlaces(input: ListPlacesInput = {}): Promise<ListPlacesOutput> {
  return api.get<ListPlacesOutput>(`/api/public/places` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListProductsInput {
  storeId?: string;
}
export interface ListProductsOutput {
  products: {
    id: string;
    name: string;
    description: string | null;
    category: string;
    price: number;
    imageUrl: string | null;
    stock: number | null;
    storeId: string;
    storeName: string;
  }[];
}
/** Products on sale, featured first; one store's products when storeId is given. */
export function listProducts(input: ListProductsInput = {}): Promise<ListProductsOutput> {
  return api.get<ListProductsOutput>(`/api/public/products` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListStoresOutput {
  stores: {
    id: string;
    name: string;
    category: string;
    location: string | null;
    description: string | null;
    logoUrl: string | null;
    bannerUrl: string | null;
    rating: number | null;
    reviews: number;
    deliveryAvailable: boolean;
    deliveryFee: number;
    pickupAvailable: boolean;
  }[];
}
/** Verified stores in the Market. */
export function listStores(): Promise<ListStoresOutput> {
  return api.get<ListStoresOutput>(`/api/public/stores`);
}
