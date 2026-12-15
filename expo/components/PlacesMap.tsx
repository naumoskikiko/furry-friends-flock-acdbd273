import { useMemo, useRef } from "react";
import { TurboModuleRegistry, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { mapDocument } from "@/lib/map-html";
import { type PlacesMapProps, useMapChannel } from "@/lib/places-map";

type WebViewModule = typeof import("react-native-webview");

// A phone whose installed app predates the map has no web view: importing it there would crash at launch.
const WebView = TurboModuleRegistry.get("RNCWebViewModule") ? (require("react-native-webview") as WebViewModule).WebView : undefined;

// Map pictures are only served to pages that say where they come from.
const PAGE_ADDRESS = "https://petkeepapp.com/";

/** Places drawn on a map. It fills the box it is put in. */
export function PlacesMap(props: PlacesMapProps) {
  const view = useRef<InstanceType<WebViewModule["WebView"]>>(null);
  const html = useMemo(() => mapDocument({ interactive: props.interactive }), [props.interactive]);
  const receive = useMapChannel(props, (command) => view.current?.injectJavaScript(`window.__host(${JSON.stringify(command)});true;`));

  if (!WebView) {
    return (
      <View className="flex-1 items-center justify-center bg-secondary px-margin">
        <Text variant="caption" className="text-center text-[15px] leading-[20px]">
          The map needs the newest version of PetKeep. Update the app to see it.
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }} pointerEvents={props.interactive ? "auto" : "none"} accessibilityLabel="Map of places">
      <WebView
        ref={view}
        source={{ html, baseUrl: PAGE_ADDRESS }}
        originWhitelist={["*"]}
        onMessage={(event) => receive(event.nativeEvent.data)}
        onContentProcessDidTerminate={() => view.current?.reload()}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        setSupportMultipleWindows={false}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        style={{ flex: 1, backgroundColor: "transparent" }}
      />
    </View>
  );
}
