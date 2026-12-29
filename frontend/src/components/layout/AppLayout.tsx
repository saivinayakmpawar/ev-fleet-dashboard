import type { ReactNode } from "react";
import styles from "./AppLayout.module.css";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

interface AppLayoutProps {
  title: string;
  breadcrumb?: string;
  lastUpdatedAt?: Date | null;
  activeAlertCount?: number;
  headerAction?: ReactNode;
  children: ReactNode;
}

export function AppLayout({ title, breadcrumb, lastUpdatedAt, activeAlertCount, headerAction, children }: AppLayoutProps) {
  return (
    <div className={styles.shell}>
      <Sidebar />
      <div className={styles.main}>
        <Topbar title={title} breadcrumb={breadcrumb} lastUpdatedAt={lastUpdatedAt} activeAlertCount={activeAlertCount} />
        <div className={styles.content}>
          {headerAction && <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}>{headerAction}</div>}
          {children}
        </div>
      </div>
    </div>
  );
}
