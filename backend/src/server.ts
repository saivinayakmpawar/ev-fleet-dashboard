import { env } from "./config/env";
import { createApp } from "./app";
import { logger } from "./utils/logger";
import { sweepOfflineVehicles } from "./services/alert.service";

const app = createApp();

const server = app.listen(env.port, () => {
  logger.info(`EV Fleet Telematics API listening on port ${env.port}`, { nodeEnv: env.nodeEnv });
});

// Periodically check for vehicles that have gone silent, since there is no
// telemetry event to react to when a vehicle simply stops sending data.
const sweepInterval = setInterval(() => {
  sweepOfflineVehicles(env.offlineAfterSeconds).catch((err) =>
    logger.error("Offline sweep failed", { message: (err as Error).message })
  );
}, 5000);

function shutdown() {
  logger.info("Shutting down");
  clearInterval(sweepInterval);
  server.close(() => process.exit(0));
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
