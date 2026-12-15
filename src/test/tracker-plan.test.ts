import { describe, expect, it } from "vitest";

import { freeAccess, planOf } from "@/lib/api-schemas/tracker";

const now = new Date("2026-12-15T12:00:00Z");
const none = { on: false, until: null };

describe("who may track a pet", () => {
  it("is off for a tracker that never had a plan", () => {
    expect(planOf([], none, now)).toEqual({ active: false, free: false, endsAt: null, ended: false });
  });

  it("is on while a plan is active and not past its end", () => {
    const plan = planOf([{ status: "active", end_date: "2027-01-14T12:00:00+00:00" }], none, now);
    expect(plan).toEqual({ active: true, free: false, endsAt: "2027-01-14T12:00:00.000Z", ended: false });
  });

  it("is off once the plan's end has passed, and says it ended", () => {
    expect(planOf([{ status: "active", end_date: "2026-12-15T11:59:59Z" }], none, now)).toMatchObject({ active: false, ended: true });
  });

  it("is off for a plan that was cancelled or marked expired, whatever its end date", () => {
    const rows = [
      { status: "cancelled", end_date: "2027-06-01T00:00:00Z" },
      { status: "expired", end_date: "2027-06-01T00:00:00Z" },
    ];
    expect(planOf(rows, none, now)).toMatchObject({ active: false, ended: true });
  });

  it("runs to the latest end when a tracker has several live plans", () => {
    const rows = [
      { status: "active", end_date: "2027-01-01T00:00:00Z" },
      { status: "active", end_date: "2027-12-01T00:00:00Z" },
    ];
    expect(planOf(rows, none, now).endsAt).toBe("2027-12-01T00:00:00.000Z");
  });

  it("is on without a plan when PetKeep turned tracking on for the account", () => {
    expect(planOf([], freeAccess({ tracking_enabled: true, tracking_enabled_until: null }, now), now)).toEqual({
      active: true,
      free: true,
      endsAt: null,
      ended: false,
    });
  });

  it("stops that free tracking at its end date", () => {
    const over = freeAccess({ tracking_enabled: true, tracking_enabled_until: "2026-12-01T00:00:00Z" }, now);
    expect(planOf([], over, now).active).toBe(false);
    expect(freeAccess({ tracking_enabled: false, tracking_enabled_until: null }, now).on).toBe(false);
  });
});
