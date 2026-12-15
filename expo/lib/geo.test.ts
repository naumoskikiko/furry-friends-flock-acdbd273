import { describe, expect, test } from "bun:test";

import { distanceKm, formatDistance, orderByDistance } from "./geo";

const skopje = { latitude: 41.9981, longitude: 21.4254 };
const bitola = { latitude: 41.0297, longitude: 21.3292 };
const tetovo = { latitude: 42.0069, longitude: 20.9715 };

describe("distance", () => {
  test("Skopje to Bitola is about 108 km in a straight line", () => {
    const km = distanceKm(skopje, bitola);
    expect(km).toBeGreaterThan(107);
    expect(km).toBeLessThan(109);
  });

  test("reads in metres under a kilometre and in kilometres above", () => {
    expect(formatDistance(0.004)).toBe("10 m");
    expect(formatDistance(0.853)).toBe("850 m");
    expect(formatDistance(0.997)).toBe("1.0 km");
    expect(formatDistance(1.24)).toBe("1.2 km");
    expect(formatDistance(12.4)).toBe("12 km");
  });
});

describe("ordering places", () => {
  test("nearest comes first once the position is known", () => {
    const near = orderByDistance([bitola, tetovo, skopje], skopje);
    expect(near.map((n) => n.item)).toEqual([skopje, tetovo, bitola]);
    expect(near[0]?.km).toBe(0);
  });

  test("without a position the order is kept and no distance is shown", () => {
    const near = orderByDistance([bitola, tetovo], undefined);
    expect(near.map((n) => n.item)).toEqual([bitola, tetovo]);
    expect(near.every((n) => n.km === undefined)).toBe(true);
  });
});
