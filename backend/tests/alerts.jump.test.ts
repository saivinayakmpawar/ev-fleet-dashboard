import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { pool } from "../src/db/pool";
import { ingestTelemetry } from "../src/services/telemetry.service";
import { resetDatabase, seedVehicle, closePool } from "./helpers";

describe("position jump alert", () => {
  beforeEach(async () => {
    await resetDatabase();
    await seedVehicle();
  });
  afterAll(closePool);

  it("stays active after the next normal reading", async () => {
    const now = Math.floor(Date.now() / 1000);
    const reading = { vehicleCode: "TEST-01", socPercent: 80, speedKph: 10, odometerKm: 1, chargingState: false, longitude: 77.5 };

    await ingestTelemetry({ ...reading, recordedAt: now, latitude: 12.9 });
    await ingestTelemetry({ ...reading, recordedAt: now + 1, latitude: 13.9 });
    await ingestTelemetry({ ...reading, recordedAt: now + 2, latitude: 13.9 });

    const { rows } = await pool.query(`SELECT "status" FROM "alerts" WHERE "conditionKey" = 'ABNORMAL_TELEMETRY'`);
    expect(rows).toEqual([{ status: "ACTIVE" }]);
  });
});
