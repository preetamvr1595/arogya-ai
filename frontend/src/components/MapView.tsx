import { useEffect, useRef } from "react";
import L from "leaflet";

export type Marker = { lat: number; lng: number; label: string; color?: string; id?: number; pulse?: boolean };

const pin = (color: string, pulse?: boolean) =>
  L.divIcon({
    className: "",
    html: `<div style="width:22px;height:22px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 2px 8px #0005;${pulse ? "outline:6px solid " + color + "44;" : ""}"></div>`,
    iconSize: [22, 22], iconAnchor: [11, 11],
  });

export default function MapView({ markers, route, onSelect, height = 280 }: {
  markers: Marker[]; route?: [number, number][]; onSelect?: (id: number) => void; height?: number;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!el.current || map.current) return;
    map.current = L.map(el.current, { zoomControl: true, attributionControl: true }).setView([20.59, 78.96], 5);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "&copy; OpenStreetMap contributors" }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    return () => { map.current?.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    const m = map.current, g = layer.current;
    if (!m || !g) return;
    g.clearLayers();
    const pts: L.LatLngExpression[] = [];
    markers.forEach((mk) => {
      const x = L.marker([mk.lat, mk.lng], { icon: pin(mk.color || "#2f6fb5", mk.pulse), title: mk.label }).addTo(g).bindTooltip(mk.label);
      if (onSelect && mk.id != null) x.on("click", () => onSelect(mk.id!));
      pts.push([mk.lat, mk.lng]);
    });
    if (route && route.length > 1) {
      L.polyline(route, { color: "#2f6fb5", weight: 5, opacity: 0.85 }).addTo(g);
      route.forEach((p) => pts.push(p));
    }
    const timer = window.setTimeout(() => {
      if (map.current !== m) return; // unmounted meanwhile
      m.invalidateSize({ animate: false });
      if (pts.length) m.fitBounds(L.latLngBounds(pts), { padding: [30, 30], maxZoom: 16, animate: false });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [markers, route, onSelect]);

  return <div ref={el} style={{ height }} className="w-full overflow-hidden rounded-2xl border border-line" role="application" aria-label="Map" />;
}
