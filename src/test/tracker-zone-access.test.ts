import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

import type { Database } from "@/integrations/supabase/types";
import { updateTrackedZone } from "@/lib/tracker-access";

function clientFor(endDate: string, owned = true) {
  const update = vi.fn();
  const from = (table: string) => {
    let writing = false;
    const result = () => {
      if (table === "safe_zones") return { data: !owned ? null : writing
        ? { id: "zone", name: "Home", center_lat: 41, center_lng: 21, radius: 50, is_active: false }
        : { tracker_id: "tracker" }, error: null };
      if (table === "pet_trackers") return { data: { id: "tracker", pet_name: "Milo", breed: null, tracker_device_id: "PK-1", pet_photo: null }, error: null };
      if (table === "find_my_pet_access") return { data: null, error: null };
      return { data: [{ tracker_id: "tracker", status: "active", end_date: endDate }], error: null };
    };
    const query = {
      select: () => query, eq: () => query, order: () => query, limit: () => Promise.resolve(result()),
      maybeSingle: () => Promise.resolve(result()),
      update: (value: unknown) => { writing = true; update(value); return query; },
    };
    return query;
  };
  return { client: { from } as unknown as SupabaseClient<Database>, update };
}

describe("safe-zone updates require an active tracker plan", () => {
  it.each([true, false])("refuses active=%s after expiry before writing or returning coordinates", async (active) => {
    const { client, update } = clientFor("2000-01-01T00:00:00Z");
    await expect(updateTrackedZone(client, "owner", "zone", active)).rejects.toMatchObject({ status: 403 });
    expect(update).not.toHaveBeenCalled();
  });

  it("updates and returns the zone while the tracker plan is active", async () => {
    const { client, update } = clientFor("2999-01-01T00:00:00Z");
    expect(await updateTrackedZone(client, "owner", "zone", false)).toMatchObject({ latitude: 41, longitude: 21, active: false });
    expect(update).toHaveBeenCalledWith({ is_active: false });
  });

  it("does not update a zone hidden by ownership policies", async () => {
    const { client, update } = clientFor("2999-01-01T00:00:00Z", false);
    await expect(updateTrackedZone(client, "owner", "zone", false)).rejects.toMatchObject({ status: 404 });
    expect(update).not.toHaveBeenCalled();
  });
});