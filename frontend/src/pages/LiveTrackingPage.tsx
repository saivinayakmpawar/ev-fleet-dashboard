import { useState } from "react";
import { AppLayout } from "../components/layout/AppLayout";
import { Card, CardHeader } from "../components/ui/Card";
import { ErrorState, LoadingState, EmptyState } from "../components/ui/States";
import { OperatingStatusPill, CommunicationStatusPill } from "../components/ui/StatusPill";
import { FleetMap } from "../components/FleetMap";
import { api } from "../api/client";
import type { FleetResponse } from "../api/types";
import { usePolling } from "../hooks/usePolling";
import styles from "./LiveTrackingPage.module.css";

export function LiveTrackingPage() {
  const fleet = usePolling<FleetResponse>(
    () => api.get<{ ok: true; data: FleetResponse }>("/api/fleet").then((r) => r.data),
    3000
  );
  const [selected, setSelected] = useState<string | null>(null);

  const vehicles = fleet.data?.vehicles ?? [];
  const located = vehicles.filter((v) => v.telemetry?.latitude != null);

  return (
    <AppLayout title="Live Tracking" breadcrumb={`${located.length} vehicle(s) with a known location`} lastUpdatedAt={fleet.lastUpdatedAt}>
      {fleet.loading && !fleet.data ? (
        <LoadingState label="Loading live positions..." />
      ) : fleet.error && !fleet.data ? (
        <ErrorState message={fleet.error} />
      ) : (
        <div className={styles.layout}>
          <Card padded={false}>
            <CardHeader title="Vehicles" subtitle={`${vehicles.length} total`} />
            <div className={styles.list}>
              {vehicles.length === 0 && <EmptyState title="No vehicles" />}
              {vehicles.map((v) => (
                <button
                  key={v.id}
                  className={[styles.row, v.id === selected ? styles.rowActive : ""].join(" ")}
                  onClick={() => setSelected(v.id)}
                >
                  <div>
                    <div className={styles.code}>{v.code}</div>
                    <div className={styles.sub}>
                      {v.telemetry?.latitude != null
                        ? `${v.telemetry.latitude.toFixed(4)}, ${v.telemetry.longitude!.toFixed(4)}`
                        : "No GPS fix"}
                    </div>
                  </div>
                  <OperatingStatusPill status={v.operatingStatus} />
                </button>
              ))}
            </div>
          </Card>

          <Card padded={false}>
            <FleetMap
              vehicles={vehicles}
              selectedId={selected}
              onSelect={setSelected}
              height="calc(100vh - 160px)"
            />
          </Card>
        </div>
      )}
      {selected &&
        (() => {
          const v = vehicles.find((x) => x.id === selected);
          if (!v) return null;
          return (
            <div style={{ marginTop: "var(--vf-space-4)" }}>
              <Card>
                <div style={{ display: "flex", gap: 24, flexWrap: "wrap", alignItems: "center" }}>
                  <strong>{v.code}</strong>
                  <CommunicationStatusPill status={v.communicationStatus} />
                  <OperatingStatusPill status={v.operatingStatus} />
                  <span>SOC: {v.telemetry?.socPercent?.toFixed(0) ?? "--"}%</span>
                  <span>Speed: {v.telemetry?.speedKph?.toFixed(0) ?? "--"} km/h</span>
                  <span>Odometer: {v.telemetry?.odometerKm?.toFixed(0) ?? "--"} km</span>
                </div>
              </Card>
            </div>
          );
        })()}
    </AppLayout>
  );
}
