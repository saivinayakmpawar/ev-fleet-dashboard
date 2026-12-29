import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, OctagonAlert } from "lucide-react";
import { AppLayout } from "../components/layout/AppLayout";
import { Card } from "../components/ui/Card";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/States";
import { CommunicationStatusPill } from "../components/ui/StatusPill";
import { VehicleArt, VEHICLE_CATEGORY_LABEL } from "../assets/VehicleArt";
import { api } from "../api/client";
import type { FleetResponse, VehicleCategory } from "../api/types";
import { usePolling } from "../hooks/usePolling";
import styles from "./VehiclesPage.module.css";

export function VehiclesPage() {
  const fleet = usePolling<FleetResponse>(
    () => api.get<{ ok: true; data: FleetResponse }>("/api/fleet").then((r) => r.data),
    5000
  );
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<VehicleCategory | "ALL">("ALL");

  const filtered = useMemo(() => {
    const vehicles = fleet.data?.vehicles ?? [];
    return vehicles.filter((v) => {
      const matchesSearch =
        !search ||
        v.code.toLowerCase().includes(search.toLowerCase()) ||
        v.name.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = category === "ALL" || v.category === category;
      return matchesSearch && matchesCategory;
    });
  }, [fleet.data, search, category]);

  return (
    <AppLayout title="Vehicles" breadcrumb={`${fleet.data?.vehicles.length ?? 0} registered`} lastUpdatedAt={fleet.lastUpdatedAt}>
      {fleet.loading && !fleet.data ? (
        <LoadingState label="Loading vehicles..." />
      ) : fleet.error && !fleet.data ? (
        <ErrorState message={fleet.error} />
      ) : (
        <>
          <div className={styles.toolbar}>
            <div className={styles.search}>
              <Search size={15} color="var(--vf-text-faint)" />
              <input
                placeholder="Search by code or name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search vehicles"
              />
            </div>
            <select
              className={styles.select}
              value={category}
              onChange={(e) => setCategory(e.target.value as VehicleCategory | "ALL")}
              aria-label="Filter by category"
            >
              <option value="ALL">All categories</option>
              {Object.entries(VEHICLE_CATEGORY_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          {filtered.length === 0 ? (
            <EmptyState title="No vehicles match" message="Try a different search term or category." />
          ) : (
            <div className={styles.grid}>
              {filtered.map((v) => (
                <Card key={v.id} padded={false} className={styles.vehCard}>
                  <Link to={`/vehicles/${v.id}`} style={{ textDecoration: "none", color: "inherit" }}>
                    <div className={styles.art}>
                      <VehicleArt category={v.category} />
                    </div>
                    <div className={styles.body}>
                      <div className={styles.topRow}>
                        <span className={styles.code}>{v.code}</span>
                        <CommunicationStatusPill status={v.communicationStatus} />
                      </div>
                      <div className={styles.name}>{VEHICLE_CATEGORY_LABEL[v.category]}</div>
                      <div className={styles.metaRow}>
                        <span>{v.telemetry ? `${v.telemetry.socPercent.toFixed(0)}% charge` : "No telemetry"}</span>
                        {v.activeAlertCount > 0 && (
                          <span className={styles.alertDot}>
                            <OctagonAlert size={12} /> {v.activeAlertCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </AppLayout>
  );
}
