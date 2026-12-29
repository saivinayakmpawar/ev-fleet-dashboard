import { useEffect, useState } from "react";
import { Download, Gauge, OctagonAlert, Route } from "lucide-react";
import { AppLayout } from "../components/layout/AppLayout";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { api } from "../api/client";
import type { Vehicle } from "../api/types";
import styles from "./ReportsPage.module.css";

export function ReportsPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vehicleId, setVehicleId] = useState("");

  useEffect(() => {
    api.get<{ ok: true; data: Vehicle[] }>("/api/vehicles").then((r) => {
      setVehicles(r.data);
      if (r.data.length) setVehicleId(r.data[0].id);
    });
  }, []);

  return (
    <AppLayout title="Reports" breadcrumb="Export CSV data for offline analysis">
      <div className={styles.grid}>
        <Card className={styles.reportCard}>
          <div className={styles.reportTitle}>
            <span className={styles.iconWrap}>
              <Gauge size={16} />
            </span>
            Telemetry history
          </div>
          <div className={styles.reportDesc}>Every accepted telemetry reading for one vehicle, in chronological order.</div>
          <select className={styles.select} value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.code} &mdash; {v.name}
              </option>
            ))}
          </select>
          <Button
            disabled={!vehicleId}
            onClick={() => {
              const v = vehicles.find((x) => x.id === vehicleId);
              api.download(`/api/vehicles/${vehicleId}/history/export`, `${v?.code ?? "vehicle"}-telemetry.csv`, { limit: 5000 });
            }}
          >
            <Download size={14} /> Download CSV
          </Button>
        </Card>

        <Card className={styles.reportCard}>
          <div className={styles.reportTitle}>
            <span className={styles.iconWrap}>
              <OctagonAlert size={16} />
            </span>
            Alert history
          </div>
          <div className={styles.reportDesc}>All alerts raised across the fleet, including lifecycle timestamps.</div>
          <Button onClick={() => api.download("/api/alerts/export", "alerts-export.csv")}>
            <Download size={14} /> Download CSV
          </Button>
        </Card>

        <Card className={styles.reportCard}>
          <div className={styles.reportTitle}>
            <span className={styles.iconWrap}>
              <Route size={16} />
            </span>
            Trip history
          </div>
          <div className={styles.reportDesc}>Detected trips across the fleet with estimated distance and duration.</div>
          <Button onClick={() => api.download("/api/trips/export", "trips-export.csv")}>
            <Download size={14} /> Download CSV
          </Button>
        </Card>
      </div>
    </AppLayout>
  );
}
