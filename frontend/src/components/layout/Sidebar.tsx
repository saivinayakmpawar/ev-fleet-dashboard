import { useState } from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutGrid,
  Truck,
  Radar,
  LineChart,
  BellRing,
  Route,
  FileBarChart2,
  Settings,
  Zap,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
} from "lucide-react";
import styles from "./Sidebar.module.css";
import { useAuth } from "../../context/AuthContext";

const NAV_ITEMS = [
  { to: "/", label: "Overview", icon: LayoutGrid, end: true },
  { to: "/vehicles", label: "Vehicles", icon: Truck },
  { to: "/live", label: "Live Tracking", icon: Radar },
  { to: "/analytics", label: "Telemetry Analytics", icon: LineChart },
  { to: "/alerts", label: "Alerts", icon: BellRing },
  { to: "/trips", label: "Trip History", icon: Route },
  { to: "/reports", label: "Reports", icon: FileBarChart2 },
  { to: "/settings", label: "Settings", icon: Settings },
];

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return (parts[0]?.[0] ?? "").toUpperCase() + (parts[1]?.[0] ?? "").toUpperCase();
}

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout } = useAuth();

  return (
    <aside className={[styles.sidebar, collapsed ? styles.collapsed : ""].join(" ")}>
      <div className={styles.brand}>
        <div className={styles.brandMark}>
          <Zap size={16} strokeWidth={2.4} />
        </div>
        {!collapsed && <span className={styles.brandName}>EV Fleet Dashboard</span>}
      </div>

      <nav className={styles.nav} aria-label="Primary">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => [styles.navLink, isActive ? styles.navLinkActive : ""].join(" ")}
            title={collapsed ? label : undefined}
          >
            <span className={styles.navIcon}>
              <Icon size={18} strokeWidth={1.8} />
            </span>
            {!collapsed && <span>{label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className={styles.footer}>
        {user && !collapsed && (
          <div className={styles.userRow}>
            <div className={styles.avatar}>{initials(user.name)}</div>
            <div className={styles.userMeta}>
              <div className={styles.userName}>{user.name}</div>
              <div className={styles.userRole}>{user.role === "ADMIN" ? "Administrator" : "Viewer / Engineer"}</div>
            </div>
          </div>
        )}
        {!collapsed && (
          <button className={styles.collapseBtn} onClick={logout} style={{ marginBottom: 6 }}>
            <LogOut size={14} />
            Sign out
          </button>
        )}
        <button
          className={styles.collapseBtn}
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
          {!collapsed && "Collapse"}
        </button>
      </div>
    </aside>
  );
}
