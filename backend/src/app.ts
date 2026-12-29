import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env";
import authRoutes from "./routes/auth.routes";
import vehicleRoutes from "./routes/vehicle.routes";
import telemetryRoutes from "./routes/telemetry.routes";
import alertRoutes from "./routes/alert.routes";
import tripRoutes from "./routes/trip.routes";
import userRoutes from "./routes/user.routes";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigin,
      credentials: true,
    })
  );
  app.use(express.json({ limit: "256kb" }));

  app.get("/health", (_req, res) => res.json({ ok: true, data: { status: "up", time: new Date().toISOString() } }));

  // telemetryRoutes must be mounted before vehicleRoutes: both share the
  // "/api" prefix, and vehicleRoutes applies `router.use(requireAuth)`
  // unconditionally to every request that reaches it. Mounting the public
  // /api/ingest route first means it is fully handled (and responds) before
  // a request could ever reach vehicleRoutes' auth check.
  app.use("/api/auth", authRoutes);
  app.use("/api", telemetryRoutes);
  app.use("/api", vehicleRoutes);
  app.use("/api/alerts", alertRoutes);
  app.use("/api/trips", tripRoutes);
  app.use("/api/users", userRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
