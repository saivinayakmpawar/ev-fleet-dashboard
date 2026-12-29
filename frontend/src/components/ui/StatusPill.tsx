import styles from "./StatusPill.module.css";
import type { AlertSeverity, CommunicationStatus, OperatingStatus } from "../../api/types";

const COMM_LABEL: Record<CommunicationStatus, string> = {
  online: "Online",
  stale: "Stale",
  offline: "Offline",
};
const COMM_COLOR: Record<CommunicationStatus, string> = {
  online: "var(--vf-status-online)",
  stale: "var(--vf-status-stale)",
  offline: "var(--vf-status-offline)",
};

const OP_LABEL: Record<OperatingStatus, string> = {
  MOVING: "Moving",
  STOPPED: "Stopped",
  CHARGING: "Charging",
  FAULTED: "Faulted",
  UNKNOWN: "Unknown",
};
const OP_COLOR: Record<OperatingStatus, string> = {
  MOVING: "var(--vf-status-moving)",
  STOPPED: "var(--vf-status-stopped)",
  CHARGING: "var(--vf-status-charging)",
  FAULTED: "var(--vf-status-faulted)",
  UNKNOWN: "var(--vf-status-offline)",
};

const SEV_LABEL: Record<AlertSeverity, string> = {
  INFO: "Info",
  WARNING: "Warning",
  CRITICAL: "Critical",
};
const SEV_COLOR: Record<AlertSeverity, string> = {
  INFO: "var(--vf-sev-info)",
  WARNING: "var(--vf-sev-warning)",
  CRITICAL: "var(--vf-sev-critical)",
};

function Pill({ label, color }: { label: string; color: string }) {
  return (
    <span className={styles.pill} style={{ color, background: `color-mix(in srgb, ${color} 14%, transparent)` }}>
      <span className={styles.dot} style={{ background: color }} aria-hidden="true" />
      {label}
    </span>
  );
}

export function CommunicationStatusPill({ status }: { status: CommunicationStatus }) {
  return <Pill label={COMM_LABEL[status]} color={COMM_COLOR[status]} />;
}

export function OperatingStatusPill({ status }: { status: OperatingStatus }) {
  return <Pill label={OP_LABEL[status]} color={OP_COLOR[status]} />;
}

export function SeverityPill({ severity }: { severity: AlertSeverity }) {
  return <Pill label={SEV_LABEL[severity]} color={SEV_COLOR[severity]} />;
}
