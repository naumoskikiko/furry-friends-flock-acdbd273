import type { SupabaseClient } from "@supabase/supabase-js";
import type { z } from "zod/v4";

import { apiError } from "@/lib/api-route";
import { freeAccess, planOf, type PlanRow, toTracker, toZone, TRACKER_COLUMNS, type TrackerPlan, ZONE_COLUMNS } from "@/lib/api-schemas/tracker";
import type { Database } from "@/integrations/supabase/types";

type Client = SupabaseClient<Database>;

/**
 * Reads what decides tracking for the signed-in person and returns each tracker's plan. Every tracker operation
 * goes through here, so the phone never decides by itself whether tracking is paid for.
 */
export async function loadPlans(supabase: Client, userId: string, now = new Date()) {
  const [access, plans] = await Promise.all([
    supabase.from("find_my_pet_access").select("tracking_enabled, tracking_enabled_until").eq("user_id", userId).maybeSingle(),
    supabase
      .from("tracker_subscriptions")
      .select("tracker_id, status, end_date")
      .eq("user_id", userId)
      .order("end_date", { ascending: false })
      .order("id")
      .limit(1000),
  ]);
  if (access.error) throw access.error;
  if (plans.error) throw plans.error;
  const free = freeAccess(access.data, now);
  const byTracker = new Map<string, PlanRow[]>();
  for (const row of plans.data) {
    const rows = byTracker.get(row.tracker_id);
    if (rows) rows.push(row);
    else byTracker.set(row.tracker_id, [row]);
  }
  return (trackerId: string): z.input<typeof TrackerPlan> => planOf(byTracker.get(trackerId) ?? [], free, now);
}

/** The signed-in person's tracker with its plan; a tracker that is not theirs is reported as missing. */
export async function loadTracker(supabase: Client, userId: string, trackerId: string) {
  const [found, planFor] = await Promise.all([
    supabase.from("pet_trackers").select(TRACKER_COLUMNS).eq("id", trackerId).eq("user_id", userId).maybeSingle(),
    loadPlans(supabase, userId),
  ]);
  if (found.error) throw found.error;
  if (!found.data) throw apiError(404, "Tracker not found");
  return toTracker(found.data, planFor(trackerId));
}

/** As `loadTracker`, and refuses when tracking is not on for it. */
export async function loadTrackedTracker(supabase: Client, userId: string, trackerId: string) {
  const tracker = await loadTracker(supabase, userId, trackerId);
  if (!tracker.plan.active) throw apiError(403, "Tracking is not on for this tracker");
  return tracker;
}

/** Zone updates reveal coordinates, so ownership alone is not enough: recheck the tracker plan first. */
export async function updateTrackedZone(supabase: Client, userId: string, zoneId: string, active: boolean) {
  const zone = await supabase.from("safe_zones").select("tracker_id").eq("id", zoneId).maybeSingle();
  if (zone.error) throw zone.error;
  if (!zone.data) throw apiError(404, "Safe zone not found");
  await loadTrackedTracker(supabase, userId, zone.data.tracker_id);
  const updated = await supabase.from("safe_zones").update({ is_active: active }).eq("id", zoneId).select(ZONE_COLUMNS).maybeSingle();
  if (updated.error) throw updated.error;
  if (!updated.data) throw apiError(404, "Safe zone not found");
  return toZone(updated.data);
}
