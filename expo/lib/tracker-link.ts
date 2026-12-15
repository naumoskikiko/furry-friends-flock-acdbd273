import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useRef, useState } from "react";
import { NativeModules, PermissionsAndroid, Platform } from "react-native";
import type { BleManager, Subscription } from "react-native-ble-plx";

import { bluetoothPermission } from "./bluetooth-permission";
import type { Coords } from "./geo";
import {
  batteryOf,
  codeOf,
  positionOf,
  RING_VALUE,
  sameCode,
  TRACKER_BATTERY,
  TRACKER_CODE,
  TRACKER_POSITION,
  TRACKER_RING,
  TRACKER_SERVICE,
} from "./tracker-payload";

type BleModule = typeof import("react-native-ble-plx");

// A phone whose installed app predates Bluetooth has no such module: importing it there would crash at launch.
const Ble: BleModule | undefined =
  Platform.OS !== "web" && NativeModules["BlePlx"] ? (require("react-native-ble-plx") as BleModule) : undefined;

/**
 * - `unavailable`: this version of the app, or this phone, cannot use Bluetooth
 * - `denied`: the person refused Bluetooth for PetKeep
 * - `off`: Bluetooth is switched off
 */
export type LinkProblem = "unavailable" | "denied" | "off";

/**
 * - `idle`: never connected on this phone; waits for a tap, because connecting asks for Bluetooth
 * - `searching`: looking for the tracker, or connecting to it
 * - `not-found`: the tracker did not answer; it is tried again by itself
 * - `connected`: positions arrive as the tracker sends them
 */
export type LinkStatus = LinkProblem | "idle" | "searching" | "not-found" | "connected";

export type NearbyTracker = { bleId: string; name: string; signal: number };
export type LivePosition = Coords & { battery: number | undefined };

/** False where Bluetooth can never work, so screens can leave its controls out. */
export const bluetoothBuiltIn = Ble !== undefined;

const USED_KEY = "petkeep.tracker-bluetooth-used";
const idKey = (code: string) => `petkeep.tracker-bluetooth-id:${code.trim().toLowerCase()}`;

let manager: BleManager | undefined;

async function allowed(afterTap: boolean): Promise<boolean> {
  if (Platform.OS !== "android") return true;
  const { PERMISSIONS, RESULTS } = PermissionsAndroid;
  // Before Android 12, finding Bluetooth devices is granted through the location permission.
  const wanted =
    Number(Platform.Version) >= 31 ? [PERMISSIONS.BLUETOOTH_SCAN, PERMISSIONS.BLUETOOTH_CONNECT] : [PERMISSIONS.ACCESS_FINE_LOCATION];
  return bluetoothPermission(
    async () => (await Promise.all(wanted.map((permission) => PermissionsAndroid.check(permission)))).every(Boolean),
    async () => {
      const answer = await PermissionsAndroid.requestMultiple(wanted);
      return wanted.every((permission) => answer[permission] === RESULTS.GRANTED);
    },
    afterTap,
  );
}

/** Asks for Bluetooth where the phone needs asking and waits until it says whether it can be used. */
async function prepare(afterTap: boolean): Promise<BleManager | LinkProblem | "idle"> {
  if (!Ble) return "unavailable";
  // Creating the iOS manager can itself prompt. After a fresh launch, wait for Connect before creating it.
  if (Platform.OS === "ios" && !afterTap && !manager) return "idle";
  try {
    if (!(await allowed(afterTap))) return "denied";
    manager ??= new Ble.BleManager();
    const ready = manager;
    const state = await new Promise<string>((resolve) => {
      let done = false;
      let watch: Subscription | undefined;
      const finish = (value: string) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        watch?.remove();
        resolve(value);
      };
      const timer = setTimeout(() => finish("PoweredOff"), 5000);
      watch = ready.onStateChange((next) => {
        if (next !== "Unknown" && next !== "Resetting") finish(next);
      }, true);
      if (done) watch.remove();
    });
    if (state === "PoweredOn") return ready;
    if (state === "Unauthorized") return "denied";
    return state === "Unsupported" ? "unavailable" : "off";
  } catch {
    return "unavailable";
  }
}

function scan(ready: BleManager, onFound: (found: NearbyTracker) => void, ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    let over = false;
    const finish = () => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      ready.stopDeviceScan().catch(() => {});
      resolve();
    };
    const timer = setTimeout(finish, ms);
    ready
      .startDeviceScan([TRACKER_SERVICE], { allowDuplicates: false }, (error, device) => {
        if (error) return finish();
        if (device) onFound({ bleId: device.id, name: device.name ?? device.localName ?? "PetKeep tracker", signal: device.rssi ?? -100 });
      })
      .catch(finish);
  });
}

/** Lists the PetKeep trackers switched on near the phone for a few seconds. Answers why when it could not look. */
export async function findNearby(onFound: (found: NearbyTracker) => void, ms = 8000): Promise<LinkProblem | undefined> {
  const ready = await prepare(true);
  if (ready === "idle") return "denied";
  if (typeof ready === "string") return ready;
  await AsyncStorage.setItem(USED_KEY, "1").catch(() => {});
  await scan(ready, onFound, ms);
  return undefined;
}

/** Asks a nearby tracker for the code printed on it, and remembers which device carries that code. */
export async function readNearby(bleId: string): Promise<{ code: string; battery: number | undefined } | undefined> {
  const ready = manager;
  if (!ready) return undefined;
  try {
    const device = await ready.connectToDevice(bleId, { timeout: 8000 });
    await device.discoverAllServicesAndCharacteristics();
    const code = codeOf((await device.readCharacteristicForService(TRACKER_SERVICE, TRACKER_CODE)).value);
    if (!code) return undefined;
    let battery: number | undefined;
    try {
      battery = batteryOf((await device.readCharacteristicForService(TRACKER_SERVICE, TRACKER_BATTERY)).value);
    } catch {
      battery = undefined;
    }
    await AsyncStorage.setItem(idKey(code), bleId).catch(() => {});
    return { code, battery };
  } catch {
    return undefined;
  } finally {
    ready.cancelDeviceConnection(bleId).catch(() => {});
  }
}

type Run = { over: boolean; watches: Subscription[]; bleId: string | undefined; timer: ReturnType<typeof setTimeout> | undefined };

/**
 * The Bluetooth connection to one tracker while its screen is open. Pass no code to keep it off. It connects by
 * itself only on a phone where the person connected before; otherwise it waits for `connect`.
 */
export function useTrackerLink(code: string | undefined, onPosition: (position: LivePosition) => void) {
  const [status, setStatus] = useState<LinkStatus>(Ble ? "idle" : "unavailable");
  const report = useRef(onPosition);
  report.current = onPosition;
  const current = useRef<Run | undefined>(undefined);
  const again = useRef<(fresh: boolean) => void>(() => {});

  const stop = useCallback(() => {
    const run = current.current;
    current.current = undefined;
    if (!run) return;
    run.over = true;
    clearTimeout(run.timer);
    run.watches.forEach((watch) => watch.remove());
    if (run.bleId) manager?.cancelDeviceConnection(run.bleId).catch(() => {});
  }, []);

  const start = useCallback(
    async (fresh: boolean, afterTap = false) => {
      stop();
      if (!code || !Ble) return;
      const run: Run = { over: false, watches: [], bleId: undefined, timer: undefined };
      current.current = run;
      setStatus("searching");
      const ready = await prepare(afterTap);
      if (run.over) return;
      if (typeof ready === "string") return setStatus(ready);
      await AsyncStorage.setItem(USED_KEY, "1").catch(() => {});
      if (fresh) await AsyncStorage.removeItem(idKey(code)).catch(() => {});
      let bleId = await AsyncStorage.getItem(idKey(code)).catch(() => null);
      if (!bleId) {
        // Not met on this phone yet: ask each tracker nearby for its code until one carries this one.
        const seen: string[] = [];
        await scan(ready, (found) => void (seen.includes(found.bleId) || seen.push(found.bleId)), 8000);
        for (const candidate of seen) {
          if (run.over) return;
          const read = await readNearby(candidate);
          if (read && sameCode(read.code, code)) {
            bleId = candidate;
            break;
          }
        }
      }
      if (run.over) return;
      const retry = (ms: number) => {
        run.timer = setTimeout(() => again.current(false), ms);
      };
      if (!bleId) {
        setStatus("not-found");
        return retry(20000);
      }
      try {
        const device = await ready.connectToDevice(bleId, { timeout: 10000 });
        run.bleId = bleId;
        if (run.over) return void ready.cancelDeviceConnection(bleId).catch(() => {});
        await device.discoverAllServicesAndCharacteristics();
        let battery: number | undefined;
        try {
          battery = batteryOf((await device.readCharacteristicForService(TRACKER_SERVICE, TRACKER_BATTERY)).value);
        } catch {
          battery = undefined;
        }
        if (run.over) return;
        run.watches.push(
          device.monitorCharacteristicForService(TRACKER_SERVICE, TRACKER_POSITION, (error, message) => {
            if (error || run.over) return;
            const at = positionOf(message?.value);
            if (at) report.current({ ...at, battery });
          }),
          ready.onDeviceDisconnected(bleId, () => {
            if (run.over) return;
            setStatus("searching");
            retry(5000);
          }),
        );
        setStatus("connected");
      } catch {
        if (run.over) return;
        setStatus("not-found");
        retry(20000);
      }
    },
    [code, stop],
  );
  again.current = (fresh) => void start(fresh);

  useEffect(() => {
    if (!code || !Ble) return;
    let gone = false;
    AsyncStorage.getItem(USED_KEY)
      .then((used) => {
        if (!gone && used) void start(false);
      })
      .catch(() => {});
    return () => {
      gone = true;
      stop();
    };
  }, [code, start, stop]);

  /** Makes the tracker ring. False when it could not be reached. */
  const ring = useCallback(async () => {
    const bleId = current.current?.bleId;
    if (!bleId || !manager) return false;
    try {
      await manager.writeCharacteristicWithResponseForDevice(bleId, TRACKER_SERVICE, TRACKER_RING, RING_VALUE);
      return true;
    } catch {
      return false;
    }
  }, []);

  /** Connects after a tap; from `not-found` it looks for the tracker afresh. */
  const connect = useCallback(() => void start(status === "not-found", true), [start, status]);

  return { status, connect, ring };
}
