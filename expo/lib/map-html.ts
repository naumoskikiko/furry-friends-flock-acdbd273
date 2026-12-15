import type { Coords } from "./geo";
import { LEAFLET_CSS, LEAFLET_JS, MARKER_GLYPHS } from "./map-assets.gen";
import { palette } from "./theme";

/** What the screen tells the map page. */
export type MapCommand =
  | { type: "places"; places: { id: string; latitude: number; longitude: number; category: string }[]; fit: boolean }
  | { type: "select"; id: string | null }
  | { type: "me"; at: Coords | null }
  | { type: "view"; at: Coords; zoom?: number; animate: boolean }
  | { type: "zoom"; by: number }
  | { type: "pet"; at: Coords | null }
  | { type: "zones"; zones: { latitude: number; longitude: number; radius: number; alert: boolean }[] }
  | { type: "trail"; points: [number, number][]; fit: boolean };

/** What the map page tells the screen. */
export type MapEvent = { type: "ready" } | { type: "pick"; id: string } | { type: "moved" } | { type: "clear" };

/** Where the map opens before any place or position is known. */
export const SKOPJE: Coords = { latitude: 41.9981, longitude: 21.4254 };

// Runs inside the map page, not in the app: plain browser script, kept to old syntax for older Android WebViews.
const PAGE_SCRIPT = `
(function () {
  var interactive = __INTERACTIVE__;
  var glyphs = __GLYPHS__;
  var map = L.map("map", {
    center: [__LAT__, __LNG__], zoom: 14, zoomControl: false, attributionControl: true,
    dragging: interactive, touchZoom: interactive, doubleClickZoom: interactive, scrollWheelZoom: interactive,
    boxZoom: false, keyboard: false, markerZoomAnimation: false
  });
  map.attributionControl.setPrefix(false);
  // The same map pictures as the website. Their server refuses a page that does not say where it comes from, so
  // each picture is asked for with the page's address, and as a shared resource so a locked-down page may draw it.
  var MAIN = "https://tile.openstreetmap.org/{z}/{x}/{y}.png", SPARE = "https://tile.openstreetmap.de/{z}/{x}/{y}.png";
  var tiles = L.tileLayer(MAIN, { maxZoom: 19, attribution: "\\u00a9 OpenStreetMap", crossOrigin: true, referrerPolicy: "origin" }).addTo(map);
  var spare = false, failed = 0;
  function useSpare() { if (!spare) { spare = true; tiles.setUrl(SPARE); } }
  tiles.on("tileerror", function () { failed += 1; if (failed >= 3) useSpare(); });
  // A refused request is answered with one fixed "blocked" picture: two different squares of the same small size.
  if (window.fetch) {
    var sizes = [];
    ["13/4583/3041", "12/2291/1520"].forEach(function (square) {
      fetch("https://tile.openstreetmap.org/" + square + ".png", { referrerPolicy: "origin" })
        .then(function (answer) { return answer.ok ? answer.blob() : null; })
        .then(function (picture) {
          sizes.push(picture ? picture.size : 0);
          if (sizes.length === 2 && sizes[0] === sizes[1] && sizes[0] < 9000) useSpare();
        })
        .catch(function () { sizes.push(-sizes.length - 1); });
    });
  }
  // The page can be laid out before it has its size, or be hidden and shown again: keep the map's measure current.
  if (window.ResizeObserver) new ResizeObserver(function () { map.invalidateSize({ pan: false }); }).observe(document.getElementById("map"));
  var layer = L.layerGroup().addTo(map);
  var markers = {}, kinds = {}, selected = null, me = null, pet = null, trail = null;
  var zoneLayer = L.layerGroup().addTo(map);

  function send(message) {
    var text = JSON.stringify(message);
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(text);
    else if (window.parent !== window) window.parent.postMessage(text, "*");
  }
  function icon(kind, on) {
    var size = on ? 46 : 36, glyph = on ? 24 : 20;
    return L.divIcon({
      className: "", iconSize: [size, size], iconAnchor: [size / 2, size / 2],
      html: '<div class="pin' + (on ? " on" : "") + '"><svg viewBox="0 0 24 24" width="' + glyph + '" height="' + glyph +
        '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        (glyphs[kind] || glyphs.other) + "</svg></div>"
    });
  }
  function select(id) {
    if (selected && markers[selected]) {
      markers[selected].setIcon(icon(kinds[selected], false));
      markers[selected].setZIndexOffset(0);
    }
    selected = id && markers[id] ? id : null;
    if (selected) {
      markers[selected].setIcon(icon(kinds[selected], true));
      markers[selected].setZIndexOffset(500);
    }
  }
  window.__host = function (m) {
    if (m.type === "places") {
      var keep = selected, points = [];
      layer.clearLayers(); markers = {}; kinds = {}; selected = null;
      m.places.forEach(function (p) {
        var marker = L.marker([p.latitude, p.longitude], { icon: icon(p.category, false), keyboard: false, interactive: interactive });
        if (interactive) marker.on("click", function () { send({ type: "pick", id: p.id }); });
        layer.addLayer(marker);
        markers[p.id] = marker; kinds[p.id] = p.category; points.push([p.latitude, p.longitude]);
      });
      select(keep);
      if (m.fit && points.length) map.fitBounds(points, { padding: [44, 44], maxZoom: 15, animate: false });
    } else if (m.type === "select") {
      select(m.id);
    } else if (m.type === "me") {
      if (!m.at) { if (me) { me.remove(); me = null; } return; }
      if (me) me.setLatLng([m.at.latitude, m.at.longitude]);
      else me = L.marker([m.at.latitude, m.at.longitude], {
        icon: L.divIcon({ className: "", iconSize: [22, 22], iconAnchor: [11, 11], html: '<div class="me"></div>' }),
        interactive: false, keyboard: false, zIndexOffset: 1000
      }).addTo(map);
    } else if (m.type === "view") {
      var zoom = m.zoom || map.getZoom();
      if (m.animate) map.flyTo([m.at.latitude, m.at.longitude], zoom, { duration: 0.6 });
      else map.setView([m.at.latitude, m.at.longitude], zoom, { animate: false });
    } else if (m.type === "zoom") {
      map.setZoom(map.getZoom() + m.by);
    } else if (m.type === "pet") {
      if (!m.at) { if (pet) { pet.remove(); pet = null; } return; }
      if (pet) pet.setLatLng([m.at.latitude, m.at.longitude]);
      else pet = L.marker([m.at.latitude, m.at.longitude], {
        icon: L.divIcon({ className: "", iconSize: [44, 44], iconAnchor: [22, 22],
          html: '<div class="pet"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + glyphs.paw + "</svg></div>" }),
        interactive: false, keyboard: false, zIndexOffset: 900
      }).addTo(map);
    } else if (m.type === "zones") {
      zoneLayer.clearLayers();
      m.zones.forEach(function (z) {
        var color = z.alert ? "__ALERT__" : "__SAFE__";
        L.circle([z.latitude, z.longitude], { radius: z.radius, color: color, fillColor: color, fillOpacity: 0.12, weight: 2, dashArray: "6 6", interactive: false }).addTo(zoneLayer);
      });
    } else if (m.type === "trail") {
      if (trail) { trail.remove(); trail = null; }
      if (m.points.length > 1) {
        trail = L.polyline(m.points, { color: "__TRAIL__", weight: 3, opacity: 0.85, dashArray: "6 5", interactive: false }).addTo(map);
        if (m.fit) map.fitBounds(trail.getBounds(), { padding: [40, 40], maxZoom: 17, animate: false });
      }
    }
  };
  window.addEventListener("message", function (event) {
    try {
      var data = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
      if (data && data.type) window.__host(data);
    } catch (error) {}
  });
  map.on("dragstart", function () { send({ type: "moved" }); });
  map.on("click", function () { send({ type: "clear" }); });
  send({ type: "ready" });
})();
`;

/**
 * The map as one self-contained page: the map library, the place symbols and the page's script all travel inside
 * the app, and only the map pictures themselves are downloaded. The phone shows it in a web view and Quick view in
 * a frame, so both run the same page.
 */
export function mapDocument(options: { interactive: boolean; center?: Coords }): string {
  const center = options.center ?? SKOPJE;
  const { keep, primary, foreground, destructive } = palette.light;
  const script = PAGE_SCRIPT.replace("__INTERACTIVE__", String(options.interactive))
    .replace("__GLYPHS__", JSON.stringify(MARKER_GLYPHS))
    .replace("__LAT__", String(center.latitude))
    .replace("__LNG__", String(center.longitude))
    .replace("__ALERT__", destructive)
    .replace("__SAFE__", keep)
    .replace("__TRAIL__", primary);
  return `<!doctype html><html><head><meta charset="utf-8">
<meta name="referrer" content="origin">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<style>${LEAFLET_CSS}
html,body,#map{height:100%;margin:0;padding:0}
body{background:#ece8e4;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}
.pin{width:100%;height:100%;box-sizing:border-box;border-radius:50%;background:#fff;color:${keep};display:flex;align-items:center;justify-content:center;box-shadow:0 1px 6px ${foreground}55}
.pin.on{color:${primary};border:3px solid ${primary};box-shadow:0 2px 10px ${foreground}66}
.pet{width:100%;height:100%;box-sizing:border-box;border-radius:50%;background:${primary};color:#fff;border:3px solid #fff;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 10px ${foreground}66}
.me{width:22px;height:22px;box-sizing:border-box;border-radius:50%;background:#2f7cf6;border:3px solid #fff;animation:me 2s ease-out infinite}
@keyframes me{0%{box-shadow:0 0 0 0 rgba(47,124,246,.45)}100%{box-shadow:0 0 0 16px rgba(47,124,246,0)}}
@media (prefers-reduced-motion: reduce){.me{animation:none;box-shadow:0 0 0 6px rgba(47,124,246,.2)}}
.leaflet-control-attribution{font:10px/14px sans-serif;color:${foreground};background:rgba(255,255,255,.7)}
</style></head><body><div id="map"></div>
<script>${LEAFLET_JS}</script>
<script>${script}</script>
</body></html>`;
}
