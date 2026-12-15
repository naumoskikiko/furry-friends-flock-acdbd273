import { type Ref, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";

import type { Coords } from "./geo";
import type { MapCommand, MapEvent } from "./map-html";

export type MapPlace = { id: string; latitude: number; longitude: number; category: string };

/** A round safe zone; `alert` draws it in the warning colour. */
export type MapZone = Coords & { radius: number; alert: boolean };

export type PlacesMapHandle = {
  /** Glides the map to a point, closing in to `zoom` when given. */
  flyTo: (at: Coords, zoom?: number) => void;
  zoomBy: (by: number) => void;
};

export type PlacesMapProps = {
  /** Keep the same array while the places are the same: a new one redraws the markers and reframes the map. */
  places: readonly MapPlace[];
  selectedId?: string | undefined;
  me?: Coords | undefined;
  /** Where a tracked pet is. The map opens on it the first time it is known. */
  pet?: Coords | undefined;
  /** Keep the same array while the zones are the same. */
  zones?: readonly MapZone[] | undefined;
  /** Where the pet has been, oldest first. Keep the same array while it is the same; a new one reframes the map. */
  trail?: readonly Coords[] | undefined;
  /** False leaves the map where it is when the places change; by default it reframes to show them all. */
  fit?: boolean | undefined;
  /** False draws a still picture of the map that passes touches to what is behind it. */
  interactive: boolean;
  onPick?: (id: string) => void;
  /** The person dragged the map. */
  onMoved?: () => void;
  /** The person tapped the map away from any place. */
  onClear?: () => void;
  ref?: Ref<PlacesMapHandle>;
};

/**
 * Keeps the map page in step with the screen. `post` delivers one command to the page; the returned `receive`
 * takes what the page sends back.
 */
export function useMapChannel(props: PlacesMapProps, post: (command: MapCommand) => void) {
  // Counts each time the page announces itself, so a page that was reloaded is told everything again.
  const [loads, setLoads] = useState(0);
  const latest = useRef(props);
  latest.current = props;
  const send = useRef(post);
  send.current = post;
  const { places, selectedId, me, interactive, pet, zones, trail } = props;
  const fit = props.fit ?? true;

  useEffect(() => {
    if (!loads) return;
    send.current({
      type: "places",
      places: places.map(({ id, latitude, longitude, category }) => ({ id, latitude, longitude, category })),
      fit,
    });
  }, [loads, places, fit]);

  useEffect(() => {
    if (loads) send.current({ type: "select", id: selectedId ?? null });
  }, [loads, selectedId, places]);

  // The page load the map was last opened on the person for.
  const centred = useRef(0);
  const lat = me?.latitude;
  const lng = me?.longitude;
  useEffect(() => {
    if (!loads) return;
    const at = lat != null && lng != null ? { latitude: lat, longitude: lng } : null;
    send.current({ type: "me", at });
    if (!at) return;
    // The still picture has no way to be moved by hand, so it keeps the person in the middle. A map that does not
    // reframe to its places opens on the person once, then stays where it is moved to.
    if (!interactive) send.current({ type: "view", at, zoom: 14, animate: false });
    else if (!fit && centred.current !== loads) {
      centred.current = loads;
      send.current({ type: "view", at, zoom: 14, animate: false });
    }
  }, [loads, lat, lng, interactive, places, fit]);

  const petLat = pet?.latitude;
  const petLng = pet?.longitude;
  // The page load the map was last opened on the pet for.
  const opened = useRef(0);
  useEffect(() => {
    if (!loads) return;
    const at = petLat != null && petLng != null ? { latitude: petLat, longitude: petLng } : null;
    send.current({ type: "pet", at });
    if (at && opened.current !== loads) {
      opened.current = loads;
      send.current({ type: "view", at, zoom: 16, animate: false });
    }
  }, [loads, petLat, petLng]);

  useEffect(() => {
    if (!loads || !zones) return;
    send.current({ type: "zones", zones: zones.map(({ latitude, longitude, radius, alert }) => ({ latitude, longitude, radius, alert })) });
  }, [loads, zones]);

  useEffect(() => {
    if (!loads || !trail) return;
    send.current({ type: "trail", points: trail.map((point) => [point.latitude, point.longitude]), fit: true });
  }, [loads, trail]);

  useImperativeHandle(
    props.ref,
    () => ({
      flyTo: (at, zoom) => send.current({ type: "view", at, animate: true, ...(zoom ? { zoom } : {}) }),
      zoomBy: (by) => send.current({ type: "zoom", by }),
    }),
    [],
  );

  return useCallback((raw: string) => {
    let event: MapEvent;
    try {
      event = JSON.parse(raw) as MapEvent;
    } catch {
      return;
    }
    if (event.type === "ready") setLoads((count) => count + 1);
    else if (event.type === "pick") latest.current.onPick?.(event.id);
    else if (event.type === "moved") latest.current.onMoved?.();
    else if (event.type === "clear") latest.current.onClear?.();
  }, []);
}
