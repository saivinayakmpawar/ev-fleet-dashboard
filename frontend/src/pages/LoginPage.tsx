import { useState } from "react";
import type { FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Zap } from "lucide-react";
import styles from "./LoginPage.module.css";
import { Button } from "../components/ui/Button";
import { useAuth } from "../context/AuthContext";

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    const from = (location.state as { from?: string })?.from ?? "/";
    return <Navigate to={from} replace />;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await login(email, password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.panel}>
        <div className={styles.brand}>
          <div className={styles.brandMark}>
            <Zap size={17} strokeWidth={2.4} />
          </div>
          <span className={styles.brandName}>EV Fleet Dashboard</span>
        </div>
        <h1 className={styles.heading}>Sign in</h1>
        <p className={styles.sub}>EV fleet telematics dashboard &mdash; demonstration environment.</p>

        {error && <div className={styles.error}>{error}</div>}

        <form onSubmit={onSubmit}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="email">
              Email
            </label>
            <input
              id="email"
              className={styles.input}
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="password">
              Password
            </label>
            <input
              id="password"
              className={styles.input}
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <Button type="submit" variant="primary" className={styles.submit} disabled={submitting}>
            {submitting ? "Signing in..." : "Sign in"}
          </Button>
        </form>

        <div className={styles.demo}>
          Demo accounts (seeded by <code>npm run db:seed</code>):
          <br />
          Admin &middot; <code>admin@fleetdemo.local</code> / <code>Admin123!</code>
          <br />
          Viewer &middot; <code>viewer@fleetdemo.local</code> / <code>Viewer123!</code>
        </div>
      </div>
    </div>
  );
}
