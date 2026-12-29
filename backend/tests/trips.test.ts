import { describe, it, expect, beforeEach, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { pool } from "../src/db/pool";
import { resetDatabase, seedUsers, seedVehicle, closePool } from "./helpers";

const app = createApp();

// Single pool teardown for the whole file: both describe blocks below share
// the same imported `pool` singleton.
afterAll(closePool);

async function loginAsAdmin() {
  const res = await request(app).post("/api/auth/login").send({ email: "admin@test.local", password: "Admin123!" });
  return res.body.data.token as string;
}

function basePayload(overrides: Record<string, unknown> = {}) {
  return {
    vehicleCode: "TEST-01",
    recordedAt: Math.floor(Date.now() / 1000),
    latitude: 37.7749,
    longitude: -122.4194,
    socPercent: 80,
    speedKph: 0,
    odometerKm: 1000,
    chargingState: false,
    ...overrides,
  };
}

describe("Trip detection", () => {
  let adminToken: string;

  beforeEach(async () => {
    await resetDatabase();
    await seedUsers();
    await seedVehicle("TEST-01");
    adminToken = await loginAsAdmin();
  });

  it("opens a trip when a vehicle transitions from STOPPED to MOVING", async () => {
    const now = Math.floor(Date.now() / 1000);
    await request(app).post("/api/ingest").send(basePayload({ recordedAt: now, speedKph: 0, odometerKm: 1000 }));
    await request(app).post("/api/ingest").send(basePayload({ recordedAt: now + 60, speedKph: 40, odometerKm: 1005 }));

    const { rows } = await pool.query(`SELECT * FROM "trips"`);
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe("IN_PROGRESS");
    // The trip is opened using the odometer reading from the same ingest
    // call that flipped the status to MOVING, not the prior stopped reading.
    expect(Number(rows[0].startOdometerKm)).toBe(1005);
  });

  it("closes the trip when the vehicle stops again, computing distance from odometer delta and marking it estimated", async () => {
    const now = Math.floor(Date.now() / 1000);
    await request(app).post("/api/ingest").send(basePayload({ recordedAt: now, speedKph: 0, odometerKm: 1000 }));
    await request(app).post("/api/ingest").send(basePayload({ recordedAt: now + 60, speedKph: 40, odometerKm: 1005 }));
    await request(app).post("/api/ingest").send(basePayload({ recordedAt: now + 600, speedKph: 0, odometerKm: 1025 }));

    const { rows } = await pool.query(`SELECT * FROM "trips"`);
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe("COMPLETED");
    // distance = end odometer (1025) - start odometer (1005, set at the
    // MOVING-transition reading, not the preceding stopped one) = 20 km.
    expect(Number(rows[0].distanceKm)).toBe(20);
    expect(rows[0].isEstimated).toBe(true);
    // duration = end reading (now+600) - start reading (now+60) = 540s.
    expect(Number(rows[0].durationSec)).toBe(540);
  });

  it("does not open a second trip while one is already in progress", async () => {
    const now = Math.floor(Date.now() / 1000);
    await request(app).post("/api/ingest").send(basePayload({ recordedAt: now, speedKph: 0 }));
    await request(app).post("/api/ingest").send(basePayload({ recordedAt: now + 60, speedKph: 30 }));
    await request(app).post("/api/ingest").send(basePayload({ recordedAt: now + 120, speedKph: 35 }));

    const { rows } = await pool.query(`SELECT * FROM "trips"`);
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe("IN_PROGRESS");
  });

  it("GET /api/trips lists trips joined with vehicle code", async () => {
    const now = Math.floor(Date.now() / 1000);
    await request(app).post("/api/ingest").send(basePayload({ recordedAt: now, speedKph: 0 }));
    await request(app).post("/api/ingest").send(basePayload({ recordedAt: now + 60, speedKph: 30 }));

    const res = await request(app).get("/api/trips").set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data[0]).toHaveProperty("vehicleCode", "TEST-01");
  });

  it("GET /api/trips/export returns a well-formed CSV with the expected header row", async () => {
    const now = Math.floor(Date.now() / 1000);
    await request(app).post("/api/ingest").send(basePayload({ recordedAt: now, speedKph: 0, odometerKm: 100 }));
    await request(app).post("/api/ingest").send(basePayload({ recordedAt: now + 60, speedKph: 30, odometerKm: 110 }));
    await request(app).post("/api/ingest").send(basePayload({ recordedAt: now + 600, speedKph: 0, odometerKm: 130 }));

    const res = await request(app).get("/api/trips/export").set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    const lines = res.text.trim().split("\r\n");
    expect(lines[0]).toBe("trip_id,vehicle,status,started_at_utc,ended_at_utc,distance_km_estimated,duration_sec");
    expect(lines).toHaveLength(2);
  });
});

describe("CSV export escaping (RFC 4180)", () => {
  let adminToken: string;

  beforeEach(async () => {
    await resetDatabase();
    await seedUsers();
    await seedVehicle("TEST-01");
    adminToken = await loginAsAdmin();
  });

  it("quotes and escapes telemetry fault codes containing commas and quotes", async () => {
    await request(app).post("/api/ingest").send(basePayload({ faultCode: 'A, "tricky" value' }));
    const { rows: vehicleRows } = await pool.query(`SELECT "id" FROM "vehicles" WHERE "code" = 'TEST-01'`);
    const res = await request(app)
      .get(`/api/vehicles/${vehicleRows[0].id}/history/export`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.text).toContain('"A, ""tricky"" value"');
  });
});
