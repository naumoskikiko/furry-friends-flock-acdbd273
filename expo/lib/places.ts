import type { AndroidSymbol, SFSymbol } from "expo-symbols";

type PlaceKind = { label: string; sf: SFSymbol; android: AndroidSymbol };

const KINDS: Partial<Record<string, PlaceKind>> = {
  vet: { label: "Vet", sf: "cross.case.fill", android: "medical_services" },
  "pet-shop": { label: "Pet store", sf: "storefront.fill", android: "storefront" },
  park: { label: "Park", sf: "tree.fill", android: "park" },
  cafe: { label: "Cafe", sf: "cup.and.saucer.fill", android: "local_cafe" },
  grooming: { label: "Grooming", sf: "scissors", android: "content_cut" },
};

const OTHER: PlaceKind = { label: "Place", sf: "mappin.and.ellipse", android: "location_on" };

/** How a place's kind reads and which symbol stands for it; a kind this version does not know reads as "Place". */
export function placeKind(category: string): PlaceKind {
  return KINDS[category] ?? OTHER;
}

// Explore filters by these four only; every other kind is found under All.
export const PLACE_FILTERS: { label: string; value: string | undefined }[] = [
  { label: "All", value: undefined },
  { label: "Vets", value: "vet" },
  { label: "Stores", value: "pet-shop" },
  { label: "Parks", value: "park" },
  { label: "Cafes", value: "cafe" },
];
