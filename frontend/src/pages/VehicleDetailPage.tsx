import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Download } from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { AppLayout } from "../components/layout/AppLayout";
import { Card, CardHeader } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/States";
import { CommunicationStatusPill, OperatingStatusPill, SeverityPill } from "../components/ui/StatusPill";
import { VehicleArt, VEHICLE_CATEGORY_LABEL } from "../assets/VehicleArt";
import { api } from "../api/client";
import { communicationStatusFor } from "../lib/status";
import type { Alert, OperatingStatus, TelemetryReading, Trip, Vehicle } from "../api/types";
import { usePolling } from "../hooks/usePolling";
import styles from "./VehicleDetailPage.module.css";

interface VehicleDetail extends Vehicle {
  latestTelemetry: {
    recordedAt: string;
    receivedAt: string;
    latitude: number | null;
    longitude: number | null;
    locationAt: string | null;
    socPercent: number;
    batteryVoltage: number | null;
    batteryTempC: number | null;
    motorTempC: number | null;
    speedKph: number;
    odometerKm: number;
    chargingState: boolean;
    faultCode: string | null;
    operatingStatus: string;
  } | null;
}

function chartData(history: TelemetryReading[], key: keyof TelemetryReading) {
  return history.map((h) => ({
    t: new Date(h.recordedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    v: h[key] as number | null,
  }));
}

export function VehicleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState<"alerts" | "trips">("alerts");

  const detail = usePolling<VehicleDetail>(
    () => api.get<{ ok: true; data: VehicleDetail }>(`/api/vehicles/${id}`).then((r) => r.data),
    5000,
    [id]
  );
  const history = usePolling<TelemetryReading[]>(
    () => api.get<{ ok: true; data: TelemetryReading[] }>(`/api/vehicles/${id}/history`, { limit: 120 }).then((r) => r.data),
    8000,
    [id]
  );
  const [alerts, setAlerts] = useState<Alert[] | null>(null);
  const [trips, setTrips] = useState<Trip[] | null>(null);

  useEffect(() => {
    if (!id) return;
    api.get<{ ok: true; data: Alert[] }>("/api/alerts", { vehicleId: id, pageSize: 20 }).then((r) => setAlerts(r.data));
    api.get<{ ok: true; data: Trip[] }>("/api/trips", { vehicleId: id, pageSize: 20 }).then((r) => setTrips(r.data));
  }, [id]);

  if (detail.loading && !detail.data) {
    return (
      <AppLayout title="Vehicle">
        <LoadingState label="Loading vehicle..." />
      </AppLayout>
    );
  }
  if (detail.error && !detail.data) {
    return (
      <AppLayout title="Vehicle">
        <ErrorState message={detail.error} />
      </AppLayout>
    );
  }
  const v = detail.data;
  if (!v) return null;

  const t = v.latestTelemetry;
  const comm = communicationStatusFor(t?.receivedAt);

  return (
    <AppLayout title={v.code} breadcrumb={v.name} lastUpdatedAt={detail.lastUpdatedAt}>
      <Card className={styles.header}>
        <div className={styles.art}>
          <VehicleArt category={v.category} />
        </div>
        <div className={styles.headerBody}>
          <div className={styles.titleRow}>
            <span className={styles.code}>{v.code}</span>
            <CommunicationStatusPill status={comm} />
            <OperatingStatusPill
              status={comm === "offline" ? "UNKNOWN" : ((t?.operatingStatus as OperatingStatus | undefined) ?? "UNKNOWN")}
            />
            {v.isSimulated && <span className={styles.sub}>Simulated vehicle</span>}
          </div>
          <div className={styles.sub}>
            {v.name} &middot; {VEHICLE_CATEGORY_LABEL[v.category]}
          </div>
          <div className={styles.sub}>
            {t ? `Last communication: ${new Date(t.receivedAt).toLocaleString()}` : "No telemetry received yet"}
          </div>
        </div>
        <Button onClick={() => id && api.download(`/api/vehicles/${id}/history/export`, `${v.code}-telemetry.csv`, { limit: 5000 })}>
          <Download size={14} /> Export telemetry CSV
        </Button>
      </Card>

      <div className={styles.grid3}>
        <Card padded={false}>
          <CardHeader title="Battery" />
          <div className={styles.kv}>
            <span>State of charge</span>
            <span>{t ? `${t.socPercent.toFixed(1)}%` : "Unavailable"}</span>
            <span>Battery voltage</span>
            <span>{t?.batteryVoltage != null ? `${t.batteryVoltage.toFixed(1)} V` : "Unavailable"}</span>
            <span>Battery temperature</span>
            <span>{t?.batteryTempC != null ? `${t.batteryTempC.toFixed(0)} °C` : "Unavailable"}</span>
            <span>Charging</span>
            <span>{t ? (t.chargingState ? "Yes" : "No") : "Unavailable"}</span>
          </div>
        </Card>
        <Card padded={false}>
          <CardHeader title="Motor" />
          <div className={styles.kv}>
            <span>Motor temperature</span>
            <span>{t?.motorTempC != null ? `${t.motorTempC.toFixed(0)} °C` : "Unavailable"}</span>
            <span>Speed</span>
            <span>{t ? `${t.speedKph.toFixed(0)} km/h` : "Unavailable"}</span>
            <span>Odometer</span>
            <span>{t ? `${t.odometerKm.toFixed(0)} km` : "Unavailable"}</span>
            <span>Active fault</span>
            <span>{t?.faultCode ?? "None"}</span>
          </div>
        </Card>
        <Card padded={false}>
          <CardHeader title="GPS" />
          <div className={styles.kv}>
            <span>Latitude</span>
            <span>{t?.latitude != null ? t.latitude.toFixed(5) : "Unavailable"}</span>
            <span>Longitude</span>
            <span>{t?.longitude != null ? t.longitude.toFixed(5) : "Unavailable"}</span>
            <span>Location as of</span>
            <span>{t?.locationAt ? new Date(t.locationAt).toLocaleTimeString() : "Unavailable"}</span>
          </div>
        </Card>
      </div>

      <div className={styles.chartsGrid}>
        <Card padded={false}>
          <CardHeader title="State of charge" subtitle="Last 120 readings" />
          <div className={styles.chartBody}>
            {history.data && history.data.length > 1 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData(history.data, "socPercent")} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--vf-border)" />
                  <XAxis dataKey="t" tick={{ fontSize: 11 }} minTickGap={24} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" width={40} />
                  <Tooltip formatter={(val) => [`${Number(val).toFixed(1)}%`, "SOC"]} />
                  <Line type="monotone" dataKey="v" stroke="var(--vf-status-online)" dot={false} strokeWidth={2} connectNulls={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState title="Not enough data yet" message="Charts need at least two telemetry readings." />
            )}
          </div>
        </Card>
        <Card padded={false}>
          <CardHeader title="Battery &amp; motor temperature" subtitle="Last 120 readings" />
          <div className={styles.chartBody}>
            {history.data && history.data.length > 1 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart margin={{ top: 8, right: 12, left: 0, bottom: 0 }} data={history.data.map((h) => ({
                  t: new Date(h.recordedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                  battery: h.batteryTempC,
                  motor: h.motorTempC,
                }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--vf-border)" />
                  <XAxis dataKey="t" tick={{ fontSize: 11 }} minTickGap={24} />
                  <YAxis tick={{ fontSize: 11 }} unit="°C" width={44} />
                  <Tooltip />
                  <Line type="monotone" dataKey="battery" name="Battery" stroke="var(--vf-sev-warning)" dot={false} strokeWidth={2} connectNulls={false} />
                  <Line type="monotone" dataKey="motor" name="Motor" stroke="var(--vf-sev-critical)" dot={false} strokeWidth={2} connectNulls={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState title="Not enough data yet" message="Charts need at least two telemetry readings." />
            )}
          </div>
        </Card>
      </div>

      <Card padded={false}>
        <div style={{ padding: "0 var(--vf-space-5)" }}>
          <div className={styles.tabs}>
            <button className={[styles.tab, tab === "alerts" ? styles.tabActive : ""].join(" ")} onClick={() => setTab("alerts")}>
              Alerts
            </button>
            <button className={[styles.tab, tab === "trips" ? styles.tabActive : ""].join(" ")} onClick={() => setTab("trips")}>
              Trips
            </button>
          </div>
        </div>
        {tab === "alerts" &&
          (alerts == null ? (
            <LoadingState />
          ) : alerts.length === 0 ? (
            <EmptyState title="No alerts for this vehicle" />
          ) : (
            alerts.map((a) => (
              <div key={a.id} className={styles.listRow}>
                <span>{a.description}</span>
                <SeverityPill severity={a.severity} />
              </div>
            ))
          ))}
        {tab === "trips" &&
          (trips == null ? (
            <LoadingState />
          ) : trips.length === 0 ? (
            <EmptyState title="No trips recorded yet" message="A trip is detected once the vehicle starts moving." />
          ) : (
            trips.map((trp) => (
              <div key={trp.id} className={styles.listRow}>
                <span>{new Date(trp.startedAt).toLocaleString()}</span>
                <span>{trp.distanceKm != null ? `${trp.distanceKm.toFixed(1)} km (est.)` : "In progress"}</span>
              </div>
            ))
          ))}
      </Card>
    </AppLayout>
  );
}
