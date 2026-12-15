import { requireOptionalNativeModule } from "expo";
import { useEffect, useSyncExternalStore } from "react";
import { Platform } from "react-native";

import type { Coords } from "./geo";

type LocationModule = typeof import("expo-location");

// A phone whose installed app predates this feature has no location module: importing it there would crash at launch.
const Location: LocationModule | undefined =
  Platform.OS === "web" || requireOptionalNativeModule("ExpoLocation") ? (require("expo-location") as LocationModule) : undefined;

/**
 * - `checking`: not looked at yet
 * - `off`: never asked, or asked and can be asked again
 * - `denied`: refused; only the phone's Settings can change it
 * - `unavailable`: this version of the app cannot read a position
 * - `on`: allowed
 */
export type LocationStatus = "checking" | "off" | "on" | "denied" | "unavailable";

type State = { status: LocationStatus; coords: Coords | undefined; finding: boolean };

let state: State = { status: Location ? "checking" : "unavailable", coords: undefined, finding: false };
const listeners = new Set<() => void>();
let users = 0;
let watching = false;
let subscription: { remove: () => void } | undefined;
let giveUp: ReturnType<typeof setTimeout> | undefined;

function set(next: Partial<State>) {
  state = { ...state, ...next };
  for (const listener of listeners) listener();
}

function stop() {
  subscription?.remove();
  subscription = undefined;
  watching = false;
  if (giveUp) clearTimeout(giveUp);
}

async function watch() {
  if (!Location || watching) return;
  watching = true;
  // A fix that never comes must not leave a spinner turning for good.
  giveUp = setTimeout(() => set({ finding: false }), 15000);
  try {
    const last = await Location.getLastKnownPositionAsync().catch(() => null);
    if (last && !state.coords) set({ coords: { latitude: last.coords.latitude, longitude: last.coords.longitude } });
    const started = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, distanceInterval: 25 }, (position) =>
      set({ coords: { latitude: position.coords.latitude, longitude: position.coords.longitude }, finding: false }),
    );
    if (users === 0 || !watching) started.remove();
    else subscription = started;
  } catch {
    watching = false;
    set({ finding: false });
  }
}

async function check() {
  if (!Location) return;
  try {
    const permission = await Location.getForegroundPermissionsAsync();
    if (permission.granted) {
      set({ status: "on" });
      void watch();
    } else {
      set({ status: permission.canAskAgain ? "off" : "denied", coords: undefined });
    }
  } catch {
    set({ status: "off" });
  }
}

/** Shows the system's question. Call it only after the person asked for something that needs their position. */
export async function askForLocation(): Promise<LocationStatus> {
  if (!Location) return "unavailable";
  set({ finding: true });
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.granted) {
      set({ status: "on" });
      void watch();
      return "on";
    }
    const status = permission.canAskAgain ? "off" : "denied";
    set({ status, finding: false });
    return status;
  } catch {
    set({ finding: false });
    return state.status;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const read = () => state;

/**
 * The person's position while a screen that uses it is open. It never asks by itself: it follows the position only
 * when access was already given, and otherwise waits for `askForLocation`.
 */
export function useMyLocation(): State {
  const current = useSyncExternalStore(subscribe, read, read);
  useEffect(() => {
    users += 1;
    if (users === 1) void check();
    return () => {
      users -= 1;
      if (users === 0) stop();
    };
  }, []);
  return current;
}
