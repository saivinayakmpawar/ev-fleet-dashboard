import { describe, it, expect, beforeEach, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { pool } from "../src/db/pool";
import { resetDatabase, seedVehicle, closePool } from "./helpers";

const app = createApp();

function basePayload(overrides: Record<string, unknown> = {}) {
  return {
    vehicleCode: "TEST-01",
    recordedAt: Math.floor(Date.now() / 1000),
    latitude: 37.7749,
    longitude: -122.4194,
    socPercent: 80,
    batteryVoltage: 400,
    batteryTempC: 30,
    motorTempC: 50,
    speedKph: 0,
    odometerKm: 1000,
    chargingState: false,
    faultCode: null,
    ...overrides,
  };
}

describe("POST /api/ingest", () => {
  beforeEach(async () => {
    await resetDatabase();
    await seedVehicle("TEST-01");
  });
  afterAll(closePool);

  it("rejects an invalid payload (missing required field) with 400", async () => {
    const payload = basePayload();
    delete (payload as Record<string, unknown>).socPercent;
    const res = await request(app).post("/api/ingest").send(payload);
    expect(res.status).toBe(400);
    expect(res.body.ok).toBe(false);
  });

  it("rejects socPercent out of range with 400", async () => {
    const res = await request(app).post("/api/ingest").send(basePayload({ socPercent: 150 }));
    expect(res.status).toBe(400);
  });

  it("rejects latitude without longitude (must both be present or both absent)", async () => {
    const res = await request(app).post("/api/ingest").send(basePayload({ longitude: null }));
    expect(res.status).toBe(400);
  });

  it("rejects telemetry for an unknown vehicle code with 400", async () => {
    const res = await request(app).post("/api/ingest").send(basePayload({ vehicleCode: "DOES-NOT-EXIST" }));
    expect(res.status).toBe(400);
    expect(res.body.error?.message ?? res.body.message).toMatch(/Unknown vehicle/i);
  });

  it("accepts a valid payload and persists it to latest_telemetry and telemetry_readings", async () => {
    const res = await request(app).post("/api/ingest").send(basePayload());
    expect(res.status).toBe(201);
    expect(res.body.data.operatingStatus).toBe("STOPPED");

    const { rows: latest } = await pool.query(`SELECT * FROM "latest_telemetry" WHERE "vehicleId" = (SELECT "id" FROM "vehicles" WHERE "code" = 'TEST-01')`);
    expect(latest).toHaveLength(1);
    expect(Number(latest[0].socPercent)).toBe(80);

    const { rows: history } = await pool.query(`SELECT * FROM "telemetry_readings"`);
    expect(history).toHaveLength(1);
  });

  it("derives MOVING status when speed > 1 kph and not charging/faulted", async () => {
    const res = await request(app).post("/api/ingest").send(basePayload({ speedKph: 45 }));
    expect(res.status).toBe(201);
    expect(res.body.data.operatingStatus).toBe("MOVING");
  });

  it("derives CHARGING status when chargingState is true, even if speed is 0", async () => {
    const res = await request(app).post("/api/ingest").send(basePayload({ chargingState: true }));
    expect(res.body.data.operatingStatus).toBe("CHARGING");
  });

  it("derives FAULTED status when a faultCode is present, overriding other signals", async () => {
    const res = await request(app).post("/api/ingest").send(basePayload({ faultCode: "ERR_42", speedKph: 30 }));
    expect(res.body.data.operatingStatus).toBe("FAULTED");
  });

  it("rejects a reading older than the vehicle's last known reading (out-of-order)", async () => {
    const now = Math.floor(Date.now() / 1000);
    await request(app).post("/api/ingest").send(basePayload({ recordedAt: now }));
    const res = await request(app).post("/api/ingest").send(basePayload({ recordedAt: now - 3600 }));
    expect(res.status).toBe(400);
  });

  it("flags an implausible GPS jump as ABNORMAL_TELEMETRY rather than trusting it", async () => {
    const now = Math.floor(Date.now() / 1000);
    await request(app).post("/api/ingest").send(basePayload({ recordedAt: now, latitude: 37.7749, longitude: -122.4194 }));
    // Second reading 1 second later but ~4400km away (Tokyo) -> implausible speed.
    await request(app)
      .post("/api/ingest")
      .send(basePayload({ recordedAt: now + 1, latitude: 35.6762, longitude: 139.6503 }));

    const { rows: alerts } = await pool.query(`SELECT * FROM "alerts" WHERE "type" = 'ABNORMAL_TELEMETRY'`);
    expect(alerts).toHaveLength(1);
  });

  it("stores multiple historical readings in order, keeping latest_telemetry as only the newest", async () => {
    const now = Math.floor(Date.now() / 1000);
    await request(app).post("/api/ingest").send(basePayload({ recordedAt: now, socPercent: 90 }));
    await request(app).post("/api/ingest").send(basePayload({ recordedAt: now + 60, socPercent: 85 }));
    await request(app).post("/api/ingest").send(basePayload({ recordedAt: now + 120, socPercent: 82 }));

    const { rows: history } = await pool.query(`SELECT "socPercent" FROM "telemetry_readings" ORDER BY "recordedAt" ASC`);
    expect(history.map((r) => Number(r.socPercent))).toEqual([90, 85, 82]);

    const { rows: latest } = await pool.query(`SELECT "socPercent" FROM "latest_telemetry"`);
    expect(Number(latest[0].socPercent)).toBe(82);
  });
});
