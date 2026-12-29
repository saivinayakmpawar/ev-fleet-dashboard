import { useEffect, useMemo, useRef } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from "react-leaflet";
import type { Map as LeafletMap } from "leaflet";
import type { FleetVehicle } from "../api/types";
import { OperatingStatusPill } from "./ui/StatusPill";

const STATUS_COLOR: Record<string, string> = {
  MOVING: "#0891b2",
  CHARGING: "#2563eb",
  FAULTED: "#dc2626",
  STOPPED: "#64748b",
  UNKNOWN: "#94a3b8",
};

function FitBounds({ vehicles }: { vehicles: FleetVehicle[] }) {
  const map = useMap();
  const didFit = useRef(false);

  useEffect(() => {
    if (didFit.current) return;
    const coords = vehicles
      .filter((v) => v.telemetry?.latitude != null && v.telemetry?.longitude != null)
      .map((v) => [v.telemetry!.latitude as number, v.telemetry!.longitude as number] as [number, number]);
    if (coords.length > 0) {
      map.fitBounds(coords, { padding: [36, 36] });
      didFit.current = true;
    }
  }, [vehicles, map]);

  return null;
}

interface FleetMapProps {
  vehicles: FleetVehicle[];
  selectedId?: string | null;
  onSelect?: (vehicleId: string) => void;
  height?: number | string;
}

export function FleetMap({ vehicles, selectedId, onSelect, height = 420 }: FleetMapProps) {
  const mapRef = useRef<LeafletMap | null>(null);

  const located = useMemo(
    () => vehicles.filter((v) => v.telemetry?.latitude != null && v.telemetry?.longitude != null),
    [vehicles]
  );

  return (
    <div style={{ height, borderRadius: "var(--vf-radius-md)", overflow: "hidden" }}>
      <MapContainer
        center={[12.97, 77.6]}
        zoom={12}
        style={{ height: "100%", width: "100%" }}
        ref={mapRef}
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        <FitBounds vehicles={located} />
        {located.map((v) => {
          const color =
            v.communicationStatus === "offline" ? STATUS_COLOR.UNKNOWN : STATUS_COLOR[v.operatingStatus] ?? STATUS_COLOR.UNKNOWN;
          const isSelected = v.id === selectedId;
          return (
            <CircleMarker
              key={v.id}
              center={[v.telemetry!.latitude as number, v.telemetry!.longitude as number]}
              radius={isSelected ? 9 : 7}
              pathOptions={{
                color: "#ffffff",
                weight: isSelected ? 3 : 2,
                fillColor: color,
                fillOpacity: 1,
              }}
              eventHandlers={{ click: () => onSelect?.(v.id) }}
            >
              <Popup>
                <strong>{v.code}</strong> &mdash; {v.name}
                <br />
                <OperatingStatusPill status={v.operatingStatus} />
                <br />
                SOC: {v.telemetry?.socPercent?.toFixed(0) ?? "--"}% &middot; {v.telemetry?.speedKph?.toFixed(0) ?? "--"} km/h
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>
    </div>
  );
}
