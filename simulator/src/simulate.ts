/**
 * Fleet simulator entrypoint: drives N virtual EVs and posts their telemetry
 * to the backend's ingest API once per tick, like a real telematics unit
 * would. Every reading this process produces is SIMULATED DATA -- it never
 * connects to, or claims to represent, a real vehicle.
 *
 * Usage:
 *   npm start                                   # 8 vehicles -> http://localhost:4000
 *   API_URL=http://localhost:4000 VEHICLE_COUNT=4 TICK_MS=1000 npm start
 */
import "dotenv/config";
import { SimulatedVehicle } from "./vehicle";

const API_URL = process.env.API_URL ?? "http://localhost:4000";
const VEHICLE_COUNT = Number(process.env.VEHICLE_COUNT ?? 8);
const TICK_MS = Number(process.env.TICK_MS ?? 1000);

const fleet = Array.from({ length: VEHICLE_COUNT }, (_, i) => new SimulatedVehicle(i));

let running = true;
let consecutiveFailures = 0;

async function postTelemetry(vehicle: SimulatedVehicle) {
  const payload = vehicle.payload();
  try {
    const res = await fetch(`${API_URL}/api/ingest`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": process.env.INGEST_API_KEY ?? "" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const body = await res.text();
      console.warn(`[simulator] ${vehicle.code} rejected (${res.status}): ${body}`);
    } else {
      consecutiveFailures = 0;
    }
  } catch (err) {
    consecutiveFailures += 1;
    if (consecutiveFailures % 10 === 1) {
      console.warn(`[simulator] cannot reach ${API_URL} (${(err as Error).message}). Retrying...`);
    }
  }
}

async function tick() {
  for (const vehicle of fleet) {
    vehicle.tick();
    await postTelemetry(vehicle);
  }
}

async function main() {
  console.log(`[SIMULATED DATA] Simulating ${VEHICLE_COUNT} virtual EVs -> ${API_URL}/api/ingest`);
  console.log("These vehicles do not exist. All telemetry is synthetic, for demonstration only.");
  console.log("Press Ctrl+C to stop.\n");

  while (running) {
    const start = Date.now();
    await tick();
    const elapsed = Date.now() - start;
    const wait = Math.max(0, TICK_MS - elapsed);
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
}

process.on("SIGINT", () => {
  console.log("\n[simulator] Stopping.");
  running = false;
  process.exit(0);
});

main().catch((err) => {
  console.error("[simulator] Fatal error:", err);
  process.exit(1);
});
