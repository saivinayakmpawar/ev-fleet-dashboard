import { useEffect, useMemo, useState } from "react";
import { Download } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { AppLayout } from "../components/layout/AppLayout";
import { Card, CardHeader } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/States";
import { api } from "../api/client";
import type { TelemetryReading, Vehicle } from "../api/types";
import styles from "./TelemetryAnalyticsPage.module.css";

type Parameter = "socPercent" | "batteryTempC" | "motorTempC" | "speedKph";

const PARAMETERS: { value: Parameter; label: string; unit: string; color: string }[] = [
  { value: "socPercent", label: "Battery SOC", unit: "%", color: "var(--vf-status-online)" },
  { value: "batteryTempC", label: "Battery temperature", unit: "°C", color: "var(--vf-sev-warning)" },
  { value: "motorTempC", label: "Motor temperature", unit: "°C", color: "var(--vf-sev-critical)" },
  { value: "speedKph", label: "Speed", unit: "km/h", color: "var(--vf-status-moving)" },
];

function todayMinus(days: number) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 16);
}

export function TelemetryAnalyticsPage() {
  const [vehicles, setVehicles] = useState<Vehicle[] | null>(null);
  const [vehicleId, setVehicleId] = useState<string>("");
  const [parameter, setParameter] = useState<Parameter>("socPercent");
  const [from, setFrom] = useState(todayMinus(1));
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 16));

  const [history, setHistory] = useState<TelemetryReading[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get<{ ok: true; data: Vehicle[] }>("/api/vehicles").then((r) => {
      setVehicles(r.data);
      if (r.data.length > 0) setVehicleId(r.data[0].id);
    });
  }, []);

  useEffect(() => {
    if (!vehicleId) return;
    setLoading(true);
    setError(null);
    api
      .get<{ ok: true; data: TelemetryReading[] }>(`/api/vehicles/${vehicleId}/history`, {
        from: new Date(from).toISOString(),
        to: new Date(to).toISOString(),
        limit: 2000,
      })
      .then((r) => setHistory(r.data))
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load telemetry"))
      .finally(() => setLoading(false));
  }, [vehicleId, from, to]);

  const param = PARAMETERS.find((p) => p.value === parameter)!;

  const chartData = useMemo(
    () =>
      (history ?? []).map((h) => ({
        t: new Date(h.recordedAt).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }),
        v: h[parameter] as number | null,
      })),
    [history, parameter]
  );

  return (
    <AppLayout title="Telemetry Analytics" breadcrumb="Historical charts across stored readings">
      <div className={styles.toolbar}>
        <div className={styles.field}>
          <label className={styles.label}>Vehicle</label>
          <select className={styles.select} value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
            {(vehicles ?? []).map((v) => (
              <option key={v.id} value={v.id}>
                {v.code} &mdash; {v.name}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.field}>
          <label className={styles.label}>Parameter</label>
          <select className={styles.select} value={parameter} onChange={(e) => setParameter(e.target.value as Parameter)}>
            {PARAMETERS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.field}>
          <label className={styles.label}>From</label>
          <input className={styles.input} type="datetime-local" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div className={styles.field}>
          <label className={styles.label}>To</label>
          <input className={styles.input} type="datetime-local" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <Button
          disabled={!vehicleId}
          onClick={() => {
            const v = vehicles?.find((x) => x.id === vehicleId);
            api.download(`/api/vehicles/${vehicleId}/history/export`, `${v?.code ?? "vehicle"}-telemetry.csv`, {
              from: new Date(from).toISOString(),
              to: new Date(to).toISOString(),
              limit: 5000,
            });
          }}
        >
          <Download size={14} /> Export CSV
        </Button>
      </div>

      <Card padded={false}>
        <CardHeader title={param.label} subtitle={`Unit: ${param.unit}`} />
        <div className={styles.chartBody}>
          {loading ? (
            <LoadingState label="Loading telemetry..." />
          ) : error ? (
            <ErrorState message={error} />
          ) : chartData.length < 2 ? (
            <EmptyState title="Not enough data in this range" message="Widen the date range or pick a different vehicle." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--vf-border)" />
                <XAxis dataKey="t" tick={{ fontSize: 11 }} minTickGap={40} />
                <YAxis tick={{ fontSize: 11 }} unit={param.unit} width={48} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="v" name={param.label} stroke={param.color} dot={false} strokeWidth={2} connectNulls={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>
    </AppLayout>
  );
}
