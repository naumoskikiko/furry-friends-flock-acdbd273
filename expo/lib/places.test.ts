import { describe, expect, test } from "bun:test";

import { orderPlaces, placeMatches } from "./places";

const centre = { latitude: 41.9981, longitude: 21.4254 };
const zoo = { name: "Zoo City Pet Shop", category: "pet-shop", latitude: 42.02, longitude: 21.45 };
const alfa = { name: "Alfa Vet", category: "vet", latitude: 41.9, longitude: 21.3 };
const park = { name: "City Park", category: "park", latitude: 41.999, longitude: 21.426 };

describe("order of places", () => {
  test("by name while the person's position is not known, with no distances", () => {
    const listed = orderPlaces([zoo, park, alfa], undefined);
    expect(listed.map((entry) => entry.item.name)).toEqual(["Alfa Vet", "City Park", "Zoo City Pet Shop"]);
    expect(listed.every((entry) => entry.km === undefined)).toBe(true);
  });

  test("nearest first once the position is known", () => {
    expect(orderPlaces([zoo, alfa, park], centre).map((entry) => entry.item.name)).toEqual(["City Park", "Zoo City Pet Shop", "Alfa Vet"]);
  });
});

describe("searching places", () => {
  test("finds a place by its name or by its kind as the website names it", () => {
    expect(placeMatches(zoo, "zoo")).toBe(true);
    expect(placeMatches(alfa, "clinic")).toBe(true);
    expect(placeMatches(park, "pet shop")).toBe(false);
  });
});
