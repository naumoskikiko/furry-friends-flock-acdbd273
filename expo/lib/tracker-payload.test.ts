import { describe, expect, test } from "bun:test";

import { batteryOf, bytesOf, codeOf, positionOf, sameCode } from "./tracker-payload";

function message(...floats: number[]): string {
  const buffer = new ArrayBuffer(floats.length * 4);
  const view = new DataView(buffer);
  floats.forEach((value, index) => view.setFloat32(index * 4, value, true));
  return Buffer.from(buffer).toString("base64");
}

describe("what a tracker sends", () => {
  test("a position message gives latitude and longitude", () => {
    const at = positionOf(message(41.9981, 21.4254, 5));
    expect(at?.latitude).toBeCloseTo(41.9981, 3);
    expect(at?.longitude).toBeCloseTo(21.4254, 3);
  });
  test("a message with no fix, out of range or cut short is not a position", () => {
    expect(positionOf(message(0, 0, 0))).toBeUndefined();
    expect(positionOf(message(123, 21, 5))).toBeUndefined();
    expect(positionOf(message(Number.NaN, 21, 5))).toBeUndefined();
    expect(positionOf("AQID")).toBeUndefined();
    expect(positionOf(null)).toBeUndefined();
  });
  test("battery is one byte of percent; 0 and above 100 are not readings", () => {
    expect(batteryOf(Buffer.from([87]).toString("base64"))).toBe(87);
    expect(batteryOf(Buffer.from([0]).toString("base64"))).toBeUndefined();
    expect(batteryOf(Buffer.from([200]).toString("base64"))).toBeUndefined();
  });
  test("the code is the printed text", () => {
    expect(codeOf(Buffer.from("PK-AB12-CD34\0").toString("base64"))).toBe("PK-AB12-CD34");
    expect(sameCode(" pk-ab12-cd34", "PK-AB12-CD34")).toBe(true);
    expect(sameCode("PK-AB12-CD34", "PK-AB12-CD35")).toBe(false);
  });
  test("bytes decode with and without padding", () => {
    expect(Array.from(bytesOf("AQ=="))).toEqual([1]);
    expect(Array.from(bytesOf("AQID"))).toEqual([1, 2, 3]);
    expect(bytesOf("not base64!").length).toBe(0);
  });
});
