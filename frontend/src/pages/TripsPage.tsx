import { useState } from "react";
import { Download } from "lucide-react";
import { AppLayout } from "../components/layout/AppLayout";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/States";
import { api } from "../api/client";
import type { PageMeta, Trip } from "../api/types";
import { usePolling } from "../hooks/usePolling";
import styles from "./AlertsPage.module.css";

const PAGE_SIZE = 20;

function formatDuration(sec: number | null) {
  if (sec == null) return "--";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s}s`;
}

export function TripsPage() {
  const [page, setPage] = useState(1);

  const trips = usePolling<{ data: Trip[]; meta: PageMeta }>(
    () =>
      api
        .get<{ ok: true; data: Trip[]; meta: PageMeta }>("/api/trips", { page, pageSize: PAGE_SIZE })
        .then((r) => ({ data: r.data, meta: r.meta })),
    8000,
    [page]
  );

  const rows = trips.data?.data ?? [];
  const meta = trips.data?.meta;
  const totalPages = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;

  return (
    <AppLayout title="Trip History" breadcrumb={meta ? `${meta.total} trips` : undefined} lastUpdatedAt={trips.lastUpdatedAt}>
      <div className={styles.toolbar}>
        <div className={styles.spacer} />
        <Button onClick={() => api.download("/api/trips/export", "trips-export.csv")}>
          <Download size={14} /> Export CSV
        </Button>
      </div>

      <Card padded={false}>
        {trips.loading && !trips.data ? (
          <LoadingState label="Loading trips..." />
        ) : trips.error && !trips.data ? (
          <ErrorState message={trips.error} />
        ) : rows.length === 0 ? (
          <EmptyState title="No trips recorded yet" message="A trip is detected once a vehicle starts moving and logged when it stops." />
        ) : (
          <>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Vehicle</th>
                  <th>Status</th>
                  <th>Started</th>
                  <th>Ended</th>
                  <th>Distance (est.)</th>
                  <th>Duration</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <strong>{t.vehicleCode}</strong>
                      <div className={styles.muted}>{t.vehicleName}</div>
                    </td>
                    <td>{t.status}</td>
                    <td>{new Date(t.startedAt).toLocaleString()}</td>
                    <td>{t.endedAt ? new Date(t.endedAt).toLocaleString() : "In progress"}</td>
                    <td>{t.distanceKm != null ? `${t.distanceKm.toFixed(1)} km` : "--"}</td>
                    <td>{formatDuration(t.durationSec)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className={styles.pagination}>
              <span>
                Page {page} of {totalPages}
              </span>
              <Button size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <Button size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          </>
        )}
      </Card>
    </AppLayout>
  );
}
