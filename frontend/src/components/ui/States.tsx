import type { ReactNode } from "react";
import { AlertTriangle, Inbox } from "lucide-react";
import styles from "./States.module.css";

export function LoadingState({ label = "Loading..." }: { label?: string }) {
  return (
    <div className={styles.wrap} role="status" aria-live="polite">
      <div className={styles.spinner} />
      <span className={styles.message}>{label}</span>
    </div>
  );
}

export function EmptyState({ title, message, icon }: { title: string; message?: string; icon?: ReactNode }) {
  return (
    <div className={styles.wrap}>
      <div className={styles.icon}>{icon ?? <Inbox size={28} strokeWidth={1.5} />}</div>
      <div className={styles.title}>{title}</div>
      {message && <div className={styles.message}>{message}</div>}
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className={styles.wrap} role="alert">
      <div className={styles.icon}>
        <AlertTriangle size={28} strokeWidth={1.5} color="var(--vf-sev-critical)" />
      </div>
      <div className={styles.title}>Something went wrong</div>
      <div className={styles.message}>{message}</div>
    </div>
  );
}
