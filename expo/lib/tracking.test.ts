import { describe, expect, test } from "bun:test";

import { agoText, batteryLow, planLine, priceText, savingPercent, sizeText, zonesLeft } from "./tracking";

const home = { id: "home", name: "Home", latitude: 41.9981, longitude: 21.4254, radius: 50, active: true };
const offers = [
  { id: "monthly", name: "30 days", days: 30, priceEur: 5 },
  { id: "yearly", name: "1 year", days: 365, priceEur: 50 },
];

describe("safe zones", () => {
  test("a pet inside the 50 m zone has not left it", () => {
    // about 33 m north of the centre
    expect(zonesLeft({ latitude: 41.9984, longitude: 21.4254 }, [home])).toEqual([]);
  });
  test("a pet beyond the zone's edge has left it", () => {
    // about 110 m north of the centre
    expect(zonesLeft({ latitude: 41.9991, longitude: 21.4254 }, [home])).toEqual([home]);
  });
  test("a zone that is switched off never alerts", () => {
    expect(zonesLeft({ latitude: 42.1, longitude: 21.4254 }, [{ ...home, active: false }])).toEqual([]);
  });
  test("no position means no alert", () => {
    expect(zonesLeft(undefined, [home])).toEqual([]);
  });
});

describe("plans", () => {
  test("the yearly plan at €50 saves 17% against €5 every 30 days", () => {
    expect(savingPercent(offers[1]!, offers)).toBe(17);
    expect(savingPercent(offers[0]!, offers)).toBe(0);
  });
  test("prices read as euros", () => {
    expect(priceText(5)).toBe("€5");
    expect(priceText(4.5)).toBe("€4.50");
  });
  test("the status line says what the plan is doing", () => {
    expect(planLine({ active: true, free: false, endsAt: new Date(2027, 3, 23, 12).toISOString(), ended: false })).toBe("Tracking on until 23 Apr 2027");
    expect(planLine({ active: true, free: true, endsAt: null, ended: false })).toBe("Tracking on");
    expect(planLine({ active: false, free: false, endsAt: null, ended: true })).toBe("Plan ended");
    expect(planLine({ active: false, free: false, endsAt: null, ended: false })).toBe("No plan yet");
  });
});

describe("readings", () => {
  const now = new Date("2026-12-15T12:00:00Z");
  test("how long ago a position came in", () => {
    expect(agoText("2026-12-15T11:59:40Z", now)).toBe("Just now");
    expect(agoText("2026-12-15T11:15:00Z", now)).toBe("45 min ago");
    expect(agoText("2026-12-15T07:00:00Z", now)).toBe("5 h ago");
    expect(agoText("2026-12-13T11:00:00Z", now)).toBe("2 days ago");
  });
  test("battery is low at 20% and under, and unknown is not low", () => {
    expect(batteryLow(20)).toBe(true);
    expect(batteryLow(21)).toBe(false);
    expect(batteryLow(null)).toBe(false);
  });
  test("zone sizes", () => {
    expect(sizeText(50)).toBe("50 m");
    expect(sizeText(2000)).toBe("2 km");
  });
});
