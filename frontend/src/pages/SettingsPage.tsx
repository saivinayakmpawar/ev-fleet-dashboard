import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { AppLayout } from "../components/layout/AppLayout";
import { Card, CardHeader } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { EmptyState, LoadingState } from "../components/ui/States";
import { useAuth } from "../context/AuthContext";
import { api, ApiError } from "../api/client";
import styles from "./SettingsPage.module.css";

interface UserRow {
  id: string;
  email: string;
  name: string;
  role: "ADMIN" | "VIEWER";
  createdAt: string;
}

export function SettingsPage() {
  const { user, logout } = useAuth();
  const [users, setUsers] = useState<UserRow[] | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"ADMIN" | "VIEWER">("VIEWER");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = user?.role === "ADMIN";

  function loadUsers() {
    if (!isAdmin) return;
    api.get<{ ok: true; data: UserRow[] }>("/api/users").then((r) => setUsers(r.data));
  }

  useEffect(loadUsers, [isAdmin]);

  async function onCreateUser(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.post("/api/users", { name, email, password, role });
      setName("");
      setEmail("");
      setPassword("");
      setRole("VIEWER");
      loadUsers();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create user");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppLayout title="Settings">
      <div className={styles.section}>
        <Card padded={false}>
          <CardHeader title="Your account" />
          <div className={styles.kv}>
            <span>Name</span>
            <span>{user?.name}</span>
            <span>Email</span>
            <span>{user?.email}</span>
            <span>Role</span>
            <span>{user?.role === "ADMIN" ? "Administrator" : "Viewer / Engineer"}</span>
          </div>
          <div style={{ padding: "0 20px 20px" }}>
            <Button variant="danger" onClick={logout}>
              Sign out
            </Button>
          </div>
        </Card>
      </div>

      {isAdmin && (
        <div className={styles.section}>
          <Card padded={false}>
            <CardHeader title="User management" subtitle="Admins can add viewer or admin accounts" />
            <form className={styles.form} onSubmit={onCreateUser}>
              <div className={styles.field}>
                <label className={styles.label}>Name</label>
                <input className={styles.input} required value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Email</label>
                <input className={styles.input} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Password</label>
                <input
                  className={styles.input}
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Role</label>
                <select className={styles.select} value={role} onChange={(e) => setRole(e.target.value as "ADMIN" | "VIEWER")}>
                  <option value="VIEWER">Viewer / Engineer</option>
                  <option value="ADMIN">Administrator</option>
                </select>
              </div>
              <Button type="submit" variant="primary" disabled={submitting}>
                {submitting ? "Adding..." : "Add user"}
              </Button>
            </form>
            {error && <div style={{ padding: "0 20px 16px", color: "var(--vf-sev-critical)", fontSize: 12.5 }}>{error}</div>}

            {users == null ? (
              <LoadingState />
            ) : users.length === 0 ? (
              <EmptyState title="No users yet" />
            ) : (
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td>{u.name}</td>
                      <td>{u.email}</td>
                      <td>{u.role === "ADMIN" ? "Administrator" : "Viewer / Engineer"}</td>
                      <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </div>
      )}
    </AppLayout>
  );
}
