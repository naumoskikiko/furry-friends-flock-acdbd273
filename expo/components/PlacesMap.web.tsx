import { useEffect, useMemo, useRef } from "react";
import { View } from "react-native";

import { mapDocument } from "@/lib/map-html";
import { type PlacesMapProps, useMapChannel } from "@/lib/places-map";

/** Places drawn on a map. It fills the box it is put in. Quick view shows the phone's own map page in a frame. */
export function PlacesMap(props: PlacesMapProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const html = useMemo(() => mapDocument({ interactive: props.interactive }), [props.interactive]);
  const receive = useMapChannel(props, (command) => frame.current?.contentWindow?.postMessage(JSON.stringify(command), "*"));

  useEffect(() => {
    const listen = (event: MessageEvent) => {
      if (event.source === frame.current?.contentWindow && typeof event.data === "string") receive(event.data);
    };
    window.addEventListener("message", listen);
    return () => window.removeEventListener("message", listen);
  }, [receive]);

  return (
    <View style={{ flex: 1 }} accessibilityLabel="Map of places">
      <iframe
        ref={frame}
        srcDoc={html}
        title="Map of places"
        style={{ border: 0, width: "100%", height: "100%", display: "block", pointerEvents: props.interactive ? "auto" : "none" }}
      />
    </View>
  );
}
