import { useState } from "react";
import { Download, Check, CheckCheck } from "lucide-react";
import { AppLayout } from "../components/layout/AppLayout";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/States";
import { SeverityPill } from "../components/ui/StatusPill";
import { api, ApiError } from "../api/client";
import type { Alert, AlertSeverity, AlertStatus, PageMeta } from "../api/types";
import { usePolling } from "../hooks/usePolling";
import { useAuth } from "../context/AuthContext";
import styles from "./AlertsPage.module.css";

const PAGE_SIZE = 20;

export function AlertsPage() {
  const { user } = useAuth();
  const [severity, setSeverity] = useState<AlertSeverity | "ALL">("ALL");
  const [status, setStatus] = useState<AlertStatus | "ALL">("ACTIVE");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);

  const alerts = usePolling<{ data: Alert[]; meta: PageMeta }>(
    () =>
      api.get<{ ok: true; data: Alert[]; meta: PageMeta }>("/api/alerts", {
        severity: severity === "ALL" ? undefined : severity,
        status: status === "ALL" ? undefined : status,
        page,
        pageSize: PAGE_SIZE,
      }).then((r) => ({ data: r.data, meta: r.meta })),
    6000,
    [severity, status, page]
  );

  async function act(id: string, action: "acknowledge" | "resolve") {
    setBusyId(id);
    try {
      await api.post(`/api/alerts/${id}/${action}`);
      alerts.refetch();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "Action failed");
    } finally {
      setBusyId(null);
    }
  }

  const rows = alerts.data?.data ?? [];
  const meta = alerts.data?.meta;
  const totalPages = meta ? Math.max(1, Math.ceil(meta.total / meta.pageSize)) : 1;

  return (
    <AppLayout title="Alerts" breadcrumb={meta ? `${meta.total} matching` : undefined} lastUpdatedAt={alerts.lastUpdatedAt}>
      <div className={styles.toolbar}>
        <select className={styles.select} value={status} onChange={(e) => { setStatus(e.target.value as AlertStatus | "ALL"); setPage(1); }}>
          <option value="ALL">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="ACKNOWLEDGED">Acknowledged</option>
          <option value="RESOLVED">Resolved</option>
        </select>
        <select className={styles.select} value={severity} onChange={(e) => { setSeverity(e.target.value as AlertSeverity | "ALL"); setPage(1); }}>
          <option value="ALL">All severities</option>
          <option value="CRITICAL">Critical</option>
          <option value="WARNING">Warning</option>
          <option value="INFO">Info</option>
        </select>
        <div className={styles.spacer} />
        <Button
          onClick={() =>
            api.download("/api/alerts/export", "alerts-export.csv", {
              severity: severity === "ALL" ? undefined : severity,
              status: status === "ALL" ? undefined : status,
            })
          }
        >
          <Download size={14} /> Export CSV
        </Button>
      </div>

      <Card padded={false}>
        {alerts.loading && !alerts.data ? (
          <LoadingState label="Loading alerts..." />
        ) : alerts.error && !alerts.data ? (
          <ErrorState message={alerts.error} />
        ) : rows.length === 0 ? (
          <EmptyState title="No alerts match these filters" />
        ) : (
          <>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Vehicle</th>
                  <th>Severity</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th>Raised</th>
                  {user?.role === "ADMIN" && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <strong>{a.vehicleCode}</strong>
                      <div className={styles.muted}>{a.vehicleName}</div>
                    </td>
                    <td>
                      <SeverityPill severity={a.severity} />
                    </td>
                    <td className={styles.desc}>{a.description}</td>
                    <td>{a.status}</td>
                    <td>
                      {new Date(a.createdAt).toLocaleString()}
                    </td>
                    {user?.role === "ADMIN" && (
                      <td>
                        <div className={styles.actions}>
                          {a.status === "ACTIVE" && (
                            <Button size="sm" disabled={busyId === a.id} onClick={() => act(a.id, "acknowledge")}>
                              <Check size={12} /> Ack
                            </Button>
                          )}
                          {a.status !== "RESOLVED" && (
                            <Button size="sm" variant="primary" disabled={busyId === a.id} onClick={() => act(a.id, "resolve")}>
                              <CheckCheck size={12} /> Resolve
                            </Button>
                          )}
                        </div>
                      </td>
                    )}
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
