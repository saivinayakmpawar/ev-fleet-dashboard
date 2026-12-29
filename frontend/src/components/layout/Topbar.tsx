import { BellRing, FlaskConical } from "lucide-react";
import { Link } from "react-router-dom";
import styles from "./Topbar.module.css";

interface TopbarProps {
  title: string;
  breadcrumb?: string;
  lastUpdatedAt?: Date | null;
  activeAlertCount?: number;
}

function formatUpdated(date: Date | null | undefined) {
  if (!date) return "No data fetched yet";
  const secondsAgo = Math.round((Date.now() - date.getTime()) / 1000);
  if (secondsAgo < 5) return "Updated just now";
  if (secondsAgo < 60) return `Updated ${secondsAgo}s ago`;
  const minutesAgo = Math.round(secondsAgo / 60);
  return `Updated ${minutesAgo}m ago`;
}

export function Topbar({ title, breadcrumb, lastUpdatedAt, activeAlertCount }: TopbarProps) {
  return (
    <header className={styles.bar}>
      <div className={styles.titleBlock}>
        <div className={styles.title}>{title}</div>
        {breadcrumb && <div className={styles.breadcrumb}>{breadcrumb}</div>}
      </div>
      <div className={styles.right}>
        <span className={styles.simBadge} title="This application runs entirely on synthetic demo data.">
          <FlaskConical size={13} strokeWidth={2.2} />
          Simulated fleet
        </span>
        <span className={styles.updated}>{formatUpdated(lastUpdatedAt)}</span>
        <Link to="/alerts" className={styles.iconBtn} aria-label="Alerts">
          <BellRing size={18} strokeWidth={1.8} />
          {!!activeAlertCount && <span className={styles.badge}>{activeAlertCount > 99 ? "99+" : activeAlertCount}</span>}
        </Link>
      </div>
    </header>
  );
}
