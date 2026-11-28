"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import type { TerrenoLibero } from "@/types/agrihub";

interface SalentoMapProps {
  terreni: TerrenoLibero[];
  selectedCoords: { lat: number; lng: number };
  onSelectCoords: (lat: number, lng: number) => void;
}

export default function SalentoMap({
  terreni,
  selectedCoords,
  onSelectCoords,
}: SalentoMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const selectionRef = useRef<L.CircleMarker | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [40.0333, 18.0667],
      zoom: 12,
      scrollWheelZoom: false,
    });

       const osmLayer = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    });

    const satelliteLayer = L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      {
        attribution: "Tiles &copy; Esri — World Imagery",
        maxZoom: 19,
      }
    );

    osmLayer.addTo(map);
    L.control
      .layers(
        {
          "Mappa Stradale": osmLayer,
          "Vista Satellitare": satelliteLayer,
        },
        undefined,
        { position: "topright" }
      )
      .addTo(map);

    // Marker per ogni terreno Terra Libera geolocalizzato
    terreni.forEach((t) => {
      if (!t.lat || !t.lng) return;
      const lat = Number(t.lat);
      const lng = Number(t.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      const marker = L.circleMarker([lat, lng], {
        radius: 9,
        color: "#163628",
        weight: 2,
        fillColor: "#2d6a4f",
        fillOpacity: 0.85,
      }).addTo(map);

      const ha = (Number(t.superficie_mq || 0) / 10000).toFixed(2);
      marker.bindPopup(
        `<div style="font-family:sans-serif;font-size:12px;line-height:1.4">
          <strong>${t.tipo || "Terreno Agricolo"}</strong><br/>
          ${t.indirizzo || "Taviano (LE)"}<br/>
          <span>Superficie: <strong>${t.superficie_mq} mq</strong> (${ha} ha)</span>
        </div>`
      );
    });

    // Pin punto selezionato per analisi Copernicus NDVI
    const sel = L.circleMarker([selectedCoords.lat, selectedCoords.lng], {
      radius: 10,
      color: "#b85d3b",
      weight: 3,
      fillColor: "#f4a261",
      fillOpacity: 0.55,
    }).addTo(map);
    sel.bindTooltip("Punto analisi NDVI", { direction: "top" });
    selectionRef.current = sel;

    map.on("click", (ev: L.LeafletMouseEvent) => {
      onSelectCoords(
        Number(ev.latlng.lat.toFixed(5)),
        Number(ev.latlng.lng.toFixed(5))
      );
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      selectionRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectionRef.current) {
      selectionRef.current.setLatLng([selectedCoords.lat, selectedCoords.lng]);
    }
  }, [selectedCoords]);

  return (
    <div
      ref={containerRef}
      className="h-[380px] w-full overflow-hidden rounded-2xl border border-[#e3ddd0]"
    />
  );
}
