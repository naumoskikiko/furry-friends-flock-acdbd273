import type { AndroidSymbol, SFSymbol } from "expo-symbols";

import { type Coords, type Near, orderByDistance } from "./geo";

type PlaceKind = { label: string; sf: SFSymbol; android: AndroidSymbol };

// The names the website uses for each kind.
const KINDS: Partial<Record<string, PlaceKind>> = {
  vet: { label: "Vet Clinic", sf: "cross.case.fill", android: "medical_services" },
  "pet-shop": { label: "Pet Shop", sf: "storefront.fill", android: "storefront" },
  park: { label: "Park", sf: "tree.fill", android: "park" },
  cafe: { label: "Pet Friendly Cafe", sf: "cup.and.saucer.fill", android: "local_cafe" },
  grooming: { label: "Grooming Salon", sf: "scissors", android: "content_cut" },
  "pet-service": { label: "Pet Service", sf: "pawprint.fill", android: "pets" },
};

const OTHER: PlaceKind = { label: "Place", sf: "mappin.and.ellipse", android: "location_on" };

/** How a place's kind reads and which symbol stands for it; a kind this version does not know reads as "Place". */
export function placeKind(category: string): PlaceKind {
  return KINDS[category] ?? OTHER;
}

// The map's pins are filtered by these four only; every other kind is found under All.
export const PLACE_FILTERS: { label: string; value: string | undefined }[] = [
  { label: "All", value: undefined },
  { label: "Vets", value: "vet" },
  { label: "Stores", value: "pet-shop" },
  { label: "Parks", value: "park" },
  { label: "Cafes", value: "cafe" },
];

// The kinds Explore lists under their own heading, in the website's order and wording.
export const PLACE_SECTIONS: { category: string; title: string }[] = [
  { category: "pet-shop", title: "Nearby Pet Shops" },
  { category: "vet", title: "Nearby Veterinarians" },
  { category: "park", title: "Nearby Parks" },
  { category: "grooming", title: "Nearby Grooming Salons" },
  { category: "cafe", title: "Nearby Pet Friendly Cafes" },
];

/** True when the typed text is in the place's name or its kind, as on the website. */
export function placeMatches(place: { name: string; category: string }, text: string): boolean {
  const q = text.trim().toLowerCase();
  if (!q) return true;
  return [place.name, placeKind(place.category).label].some((field) => field.toLowerCase().includes(q));
}

/**
 * The order places are listed in: nearest first once the person's position is known, by name until then, so
 * nothing is ever ranked from a made-up starting point.
 */
export function orderPlaces<T extends Coords & { name: string }>(places: readonly T[], from: Coords | undefined): Near<T>[] {
  if (from) return orderByDistance(places, from);
  return orderByDistance([...places].sort((a, b) => a.name.localeCompare(b.name)), undefined);
}
