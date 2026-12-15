import type { Coords } from "./geo";

// What a PetKeep tracker speaks over Bluetooth. The same numbers the website uses.
export const TRACKER_SERVICE = "0000fff0-0000-1000-8000-00805f9b34fb";
export const TRACKER_CODE = "0000fff1-0000-1000-8000-00805f9b34fb";
export const TRACKER_BATTERY = "0000fff2-0000-1000-8000-00805f9b34fb";
export const TRACKER_POSITION = "0000fff3-0000-1000-8000-00805f9b34fb";
export const TRACKER_RING = "0000fff5-0000-1000-8000-00805f9b34fb";
/** The one byte that makes a tracker ring, as Bluetooth values travel. */
export const RING_VALUE = "AQ==";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/** The bytes of a Bluetooth value; anything that is not base64 gives no bytes. */
export function bytesOf(base64: string | null | undefined): Uint8Array {
  const text = (base64 ?? "").replace(/=+$/, "");
  const out = new Uint8Array(Math.floor((text.length * 3) / 4));
  let bits = 0;
  let held = 0;
  let at = 0;
  for (const char of text) {
    const value = ALPHABET.indexOf(char);
    if (value < 0) return new Uint8Array(0);
    held = (held << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[at++] = (held >> bits) & 0xff;
    }
  }
  return out.subarray(0, at);
}

/** A tracker's position message: latitude, longitude and accuracy as three little-endian 32-bit floats. */
export function positionOf(base64: string | null | undefined): Coords | undefined {
  const bytes = bytesOf(base64);
  if (bytes.length < 8) return undefined;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const latitude = view.getFloat32(0, true);
  const longitude = view.getFloat32(4, true);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return undefined;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return undefined;
  // A tracker with no fix yet reports the origin.
  if (latitude === 0 && longitude === 0) return undefined;
  return { latitude, longitude };
}

/** A tracker's battery message: one byte, in percent. */
export function batteryOf(base64: string | null | undefined): number | undefined {
  const level = bytesOf(base64)[0];
  return level !== undefined && level >= 1 && level <= 100 ? level : undefined;
}

/** A tracker's code message: its printed code as plain text. */
export function codeOf(base64: string | null | undefined): string {
  return String.fromCharCode(...bytesOf(base64))
    .replace(/[^\x20-\x7e]/g, "")
    .trim();
}

/** Codes are compared as people read them: without regard to case or spaces around them. */
export function sameCode(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}
