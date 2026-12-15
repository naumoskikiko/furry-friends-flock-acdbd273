import { z } from "zod/v4";

/** Whether a tracker may be followed right now, and until when. */
export const TrackerPlan = z.object({
  active: z.boolean(),
  // Tracking was turned on for the account by PetKeep itself, with no plan bought.
  free: z.boolean(),
  // When tracking stops. Null while it is off, or on with no end.
  endsAt: z.iso.datetime({ offset: true }).nullable(),
  // The tracker had a plan before and it is over.
  ended: z.boolean(),
});

export const Tracker = z.object({
  id: z.uuid(),
  petName: z.string(),
  breed: z.string().nullable(),
  // The code printed on the tracker.
  deviceId: z.string(),
  photoUrl: z.string().nullable(),
  plan: TrackerPlan,
});

export const TrackerPosition = z.object({
  latitude: z.number(),
  longitude: z.number(),
  // Percent. Null when the tracker did not report it.
  battery: z.number().nullable(),
  at: z.iso.datetime({ offset: true }),
});

export const SafeZone = z.object({
  id: z.uuid(),
  name: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  // Metres from the centre.
  radius: z.number(),
  active: z.boolean(),
});

/** A plan as it is offered: how long it lasts and what it costs for one tracker. */
export const TrackerPlanOffer = z.object({
  id: z.string(),
  name: z.string(),
  days: z.number(),
  priceEur: z.number(),
});

export const TRACKER_PLAN_OFFERS: z.input<typeof TrackerPlanOffer>[] = [
  { id: "monthly", name: "30 days", days: 30, priceEur: 5 },
  { id: "yearly", name: "1 year", days: 365, priceEur: 50 },
];

/** The sizes a safe zone can have, in metres. */
export const SAFE_ZONE_RADII = [50, 100, 250, 500, 1000, 2000] as const;

export type PlanRow = { status: string; end_date: string };
export type AccessRow = { tracking_enabled: boolean; tracking_enabled_until: string | null };

const iso = (value: string) => new Date(value).toISOString();

/** Tracking PetKeep turned on for an account by hand: on until its end date, or with no end. */
export function freeAccess(row: AccessRow | null, now: Date): { on: boolean; until: string | null } {
  if (!row?.tracking_enabled) return { on: false, until: null };
  if (!row.tracking_enabled_until) return { on: true, until: null };
  return new Date(row.tracking_enabled_until).getTime() > now.getTime()
    ? { on: true, until: iso(row.tracking_enabled_until) }
    : { on: false, until: null };
}

/**
 * The one rule for who may track: a tracker is on while it has a plan that is active and not past its end, or
 * while PetKeep turned tracking on for the account. `rows` are the plans of that one tracker.
 */
export function planOf(rows: readonly PlanRow[], free: { on: boolean; until: string | null }, now: Date): z.input<typeof TrackerPlan> {
  let latest: number | undefined;
  for (const row of rows) {
    const end = new Date(row.end_date).getTime();
    if (row.status === "active" && end > now.getTime() && (latest === undefined || end > latest)) latest = end;
  }
  if (latest !== undefined) return { active: true, free: false, endsAt: new Date(latest).toISOString(), ended: false };
  if (free.on) return { active: true, free: true, endsAt: free.until, ended: false };
  return { active: false, free: false, endsAt: null, ended: rows.length > 0 };
}

export const TRACKER_COLUMNS = "id, pet_name, breed, tracker_device_id, pet_photo";
export type TrackerRow = { id: string; pet_name: string; breed: string | null; tracker_device_id: string; pet_photo: string | null };

export function toTracker(row: TrackerRow, plan: z.input<typeof TrackerPlan>): z.input<typeof Tracker> {
  return {
    id: row.id,
    petName: row.pet_name.trim(),
    breed: row.breed?.trim() || null,
    deviceId: row.tracker_device_id,
    photoUrl: row.pet_photo?.trim() || null,
    plan,
  };
}

export const POSITION_COLUMNS = "latitude, longitude, battery_level, created_at";
export type PositionRow = { latitude: number; longitude: number; battery_level: number | null; created_at: string };

export function toPosition(row: PositionRow): z.input<typeof TrackerPosition> {
  return {
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    // Trackers that cannot read their battery report 0.
    battery: row.battery_level && row.battery_level > 0 ? Math.min(100, row.battery_level) : null,
    at: iso(row.created_at),
  };
}

export const ZONE_COLUMNS = "id, name, center_lat, center_lng, radius, is_active";
export type ZoneRow = { id: string; name: string; center_lat: number; center_lng: number; radius: number; is_active: boolean };

export function toZone(row: ZoneRow): z.input<typeof SafeZone> {
  return {
    id: row.id,
    name: row.name.trim() || "Safe zone",
    latitude: Number(row.center_lat),
    longitude: Number(row.center_lng),
    radius: row.radius,
    active: row.is_active,
  };
}
