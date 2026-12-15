export type Coords = { latitude: number; longitude: number };

/** Straight-line distance between two points on the ground, in kilometres. */
export function distanceKm(from: Coords, to: Coords): number {
  const rad = Math.PI / 180;
  const dLat = (to.latitude - from.latitude) * rad;
  const dLng = (to.longitude - from.longitude) * rad;
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(from.latitude * rad) * Math.cos(to.latitude * rad) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** A distance as people say it: metres to the nearest ten under a kilometre, one decimal under ten, whole after. */
export function formatDistance(km: number): string {
  if (km < 0.995) return `${Math.max(10, Math.round((km * 1000) / 10) * 10)} m`;
  if (km < 9.95) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
}

export type Near<T> = { item: T; km: number | undefined };

/**
 * Nearest first when the person's position is known. Without one the given order is kept and no distance is
 * attached, so nothing is ever measured from a made-up starting point.
 */
export function orderByDistance<T extends Coords>(items: readonly T[], from: Coords | undefined): Near<T>[] {
  if (!from) return items.map((item) => ({ item, km: undefined }));
  return items.map((item) => ({ item, km: distanceKm(from, item) })).sort((a, b) => a.km - b.km);
}
