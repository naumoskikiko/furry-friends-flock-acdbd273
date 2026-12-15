import { type Ref, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";

import type { Coords } from "./geo";
import type { MapCommand, MapEvent } from "./map-html";

export type MapPlace = { id: string; latitude: number; longitude: number; category: string };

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
  const { places, selectedId, me, interactive } = props;

  useEffect(() => {
    if (!loads) return;
    send.current({
      type: "places",
      places: places.map(({ id, latitude, longitude, category }) => ({ id, latitude, longitude, category })),
      fit: true,
    });
  }, [loads, places]);

  useEffect(() => {
    if (loads) send.current({ type: "select", id: selectedId ?? null });
  }, [loads, selectedId, places]);

  const lat = me?.latitude;
  const lng = me?.longitude;
  useEffect(() => {
    if (!loads) return;
    const at = lat != null && lng != null ? { latitude: lat, longitude: lng } : null;
    send.current({ type: "me", at });
    // The still picture has no way to be moved by hand, so it keeps the person in the middle.
    if (at && !interactive) send.current({ type: "view", at, zoom: 14, animate: false });
  }, [loads, lat, lng, interactive, places]);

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
