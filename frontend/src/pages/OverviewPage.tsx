import { Link } from "react-router-dom";
import { Truck, Wifi, WifiOff, Navigation2, OctagonAlert, BatteryMedium } from "lucide-react";
import { AppLayout } from "../components/layout/AppLayout";
import { Card, CardHeader } from "../components/ui/Card";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/States";
import { FleetMap } from "../components/FleetMap";
import { api } from "../api/client";
import type { Alert, FleetResponse } from "../api/types";
import { usePolling } from "../hooks/usePolling";
import styles from "./OverviewPage.module.css";

function socColor(soc: number) {
  if (soc < 20) return "var(--vf-sev-critical)";
  if (soc < 40) return "var(--vf-sev-warning)";
  return "var(--vf-status-online)";
}

function timeAgo(iso: string) {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  return `${hrs}h ago`;
}

export function OverviewPage() {
  const fleet = usePolling<FleetResponse>(
    () => api.get<{ ok: true; data: FleetResponse }>("/api/fleet").then((r) => r.data),
    4000
  );
  const alerts = usePolling<Alert[]>(
    () => api.get<{ ok: true; data: Alert[] }>("/api/alerts", { status: "ACTIVE", pageSize: 6 }).then((r) => r.data),
    5000
  );

  const summary = fleet.data?.summary;

  return (
    <AppLayout title="Fleet Overview" lastUpdatedAt={fleet.lastUpdatedAt} activeAlertCount={summary?.criticalAlerts}>
      {fleet.loading && !fleet.data ? (
        <LoadingState label="Loading fleet state..." />
      ) : fleet.error && !fleet.data ? (
        <ErrorState message={fleet.error} />
      ) : (
        <>
          <div className={styles.summaryGrid}>
            <Card className={styles.statCard}>
              <span className={styles.statHeader}>
                <Truck size={15} /> Total vehicles
              </span>
              <span className={styles.statValue}>{summary?.total ?? "--"}</span>
            </Card>
            <Card className={styles.statCard}>
              <span className={styles.statHeader}>
                <Wifi size={15} color="var(--vf-status-online)" /> Online
              </span>
              <span className={styles.statValue}>{summary?.online ?? "--"}</span>
            </Card>
            <Card className={styles.statCard}>
              <span className={styles.statHeader}>
                <WifiOff size={15} color="var(--vf-status-offline)" /> Offline
              </span>
              <span className={styles.statValue}>{summary?.offline ?? "--"}</span>
            </Card>
            <Card className={styles.statCard}>
              <span className={styles.statHeader}>
                <Navigation2 size={15} color="var(--vf-status-moving)" /> Moving
              </span>
              <span className={styles.statValue}>{summary?.moving ?? "--"}</span>
            </Card>
            <Card className={styles.statCard}>
              <span className={styles.statHeader}>
                <OctagonAlert size={15} color="var(--vf-sev-critical)" /> Critical alerts
              </span>
              <span className={styles.statValue}>{summary?.criticalAlerts ?? "--"}</span>
            </Card>
            <Card className={styles.statCard}>
              <span className={styles.statHeader}>
                <BatteryMedium size={15} /> Avg. charge
              </span>
              <span className={styles.statValue}>{summary?.avgSocPercent != null ? `${summary.avgSocPercent}%` : "--"}</span>
            </Card>
          </div>

          <div className={styles.mainGrid}>
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--vf-space-5)" }}>
              <Card padded={false}>
                <CardHeader title="Fleet map" subtitle="Vehicles with a known location" />
                <div style={{ padding: 12 }}>
                  <FleetMap vehicles={fleet.data?.vehicles ?? []} height={360} />
                </div>
              </Card>

              <Card padded={false}>
                <CardHeader title="Vehicles" subtitle={`${fleet.data?.vehicles.length ?? 0} registered`} />
                {fleet.data && fleet.data.vehicles.length > 0 ? (
                  fleet.data.vehicles.map((v) => (
                    <Link to={`/vehicles/${v.id}`} key={v.id} className={styles.listRow}>
                      <div>
                        <div className={styles.vehCode}>{v.code}</div>
                        <div className={styles.vehName}>{v.name}</div>
                      </div>
                      {v.telemetry ? (
                        <div className={styles.socWrap}>
                          <div className={styles.socBar}>
                            <div
                              className={styles.socFill}
                              style={{ width: `${v.telemetry.socPercent}%`, background: socColor(v.telemetry.socPercent) }}
                            />
                          </div>
                          {v.telemetry.socPercent.toFixed(0)}%
                        </div>
                      ) : (
                        <span className={styles.vehName}>No data</span>
                      )}
                    </Link>
                  ))
                ) : (
                  <EmptyState title="No vehicles yet" message="Register a vehicle or start the simulator." />
                )}
              </Card>
            </div>

            <Card padded={false}>
              <CardHeader title="Active alerts" subtitle="Most recent first" />
              {alerts.data && alerts.data.length > 0 ? (
                <>
                  {alerts.data.map((a) => (
                    <div key={a.id} className={styles.alertRow}>
                      <div className={styles.alertTop}>
                        <span className={styles.alertVehicle}>{a.vehicleCode}</span>
                      </div>
                      <div className={styles.alertDesc}>{a.description}</div>
                      <div className={styles.alertTime}>{timeAgo(a.createdAt)}</div>
                    </div>
                  ))}
                  <Link to="/alerts" className={styles.viewAll}>
                    View all alerts
                  </Link>
                </>
              ) : (
                <EmptyState title="No active alerts" message="The fleet is currently clear of warnings." />
              )}
            </Card>
          </div>
        </>
      )}
    </AppLayout>
  );
}
