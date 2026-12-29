import { describe, it, expect, beforeEach, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { pool } from "../src/db/pool";
import { resetDatabase, seedUsers, seedVehicle, closePool } from "./helpers";

const app = createApp();

async function loginAs(role: "admin" | "viewer") {
  const res = await request(app)
    .post("/api/auth/login")
    .send({ email: `${role}@test.local`, password: role === "admin" ? "Admin123!" : "Viewer123!" });
  return res.body.data.token as string;
}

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

describe("Alert engine", () => {
  let adminToken: string;

  beforeEach(async () => {
    await resetDatabase();
    await seedUsers();
    await seedVehicle("TEST-01");
    adminToken = await loginAs("admin");
  });
  afterAll(closePool);

  it("raises a LOW_BATTERY alert when SOC is below threshold and not charging", async () => {
    const res = await request(app).post("/api/ingest").send(basePayload({ socPercent: 15, chargingState: false }));
    expect(res.status).toBe(201);

    const { rows } = await pool.query(`SELECT * FROM "alerts" WHERE "type" = 'LOW_BATTERY'`);
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe("ACTIVE");
  });

  it("does NOT raise LOW_BATTERY when SOC is low but the vehicle is charging", async () => {
    await request(app).post("/api/ingest").send(basePayload({ socPercent: 10, chargingState: true }));
    const { rows } = await pool.query(`SELECT * FROM "alerts" WHERE "type" = 'LOW_BATTERY'`);
    expect(rows).toHaveLength(0);
  });

  it("does not create a duplicate LOW_BATTERY alert for a continuing condition", async () => {
    const now = Math.floor(Date.now() / 1000);
    await request(app).post("/api/ingest").send(basePayload({ recordedAt: now, socPercent: 15 }));
    await request(app).post("/api/ingest").send(basePayload({ recordedAt: now + 60, socPercent: 14 }));
    await request(app).post("/api/ingest").send(basePayload({ recordedAt: now + 120, socPercent: 13 }));

    const { rows } = await pool.query(`SELECT * FROM "alerts" WHERE "type" = 'LOW_BATTERY'`);
    expect(rows).toHaveLength(1);
  });

  it("auto-resolves a LOW_BATTERY alert once SOC recovers above threshold", async () => {
    const now = Math.floor(Date.now() / 1000);
    await request(app).post("/api/ingest").send(basePayload({ recordedAt: now, socPercent: 15 }));
    let { rows } = await pool.query(`SELECT * FROM "alerts" WHERE "type" = 'LOW_BATTERY'`);
    expect(rows[0].status).toBe("ACTIVE");

    await request(app).post("/api/ingest").send(basePayload({ recordedAt: now + 60, socPercent: 60 }));
    ({ rows } = await pool.query(`SELECT * FROM "alerts" WHERE "type" = 'LOW_BATTERY'`));
    expect(rows[0].status).toBe("RESOLVED");
  });

  it("raises a HIGH_BATTERY_TEMP CRITICAL alert over threshold", async () => {
    await request(app).post("/api/ingest").send(basePayload({ batteryTempC: 70 }));
    const { rows } = await pool.query(`SELECT * FROM "alerts" WHERE "type" = 'HIGH_BATTERY_TEMP'`);
    expect(rows).toHaveLength(1);
    expect(rows[0].severity).toBe("CRITICAL");
  });

  it("raises a DIAGNOSTIC_FAULT alert when a fault code is present", async () => {
    await request(app).post("/api/ingest").send(basePayload({ faultCode: "ERR_OVERTEMP" }));
    const { rows } = await pool.query(`SELECT * FROM "alerts" WHERE "type" = 'DIAGNOSTIC_FAULT'`);
    expect(rows).toHaveLength(1);
    expect(rows[0].description).toMatch(/ERR_OVERTEMP/);
  });

  it("GET /api/alerts returns alerts joined with vehicle code/name", async () => {
    await request(app).post("/api/ingest").send(basePayload({ socPercent: 15 }));
    const res = await request(app).get("/api/alerts").set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data[0]).toHaveProperty("vehicleCode", "TEST-01");
  });

  it("POST /api/alerts/:id/acknowledge transitions ACTIVE -> ACKNOWLEDGED and records who", async () => {
    await request(app).post("/api/ingest").send(basePayload({ socPercent: 15 }));
    const { rows } = await pool.query(`SELECT "id" FROM "alerts" LIMIT 1`);
    const alertId = rows[0].id;

    const res = await request(app)
      .post(`/api/alerts/${alertId}/acknowledge`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe("ACKNOWLEDGED");
    expect(res.body.data.acknowledgedBy).toBeTruthy();
  });

  it("refuses to acknowledge an alert that is not ACTIVE", async () => {
    await request(app).post("/api/ingest").send(basePayload({ socPercent: 15 }));
    const { rows } = await pool.query(`SELECT "id" FROM "alerts" LIMIT 1`);
    const alertId = rows[0].id;
    await request(app).post(`/api/alerts/${alertId}/acknowledge`).set("Authorization", `Bearer ${adminToken}`);

    const res = await request(app)
      .post(`/api/alerts/${alertId}/acknowledge`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(400);
  });

  it("GET /api/alerts/export produces correctly-escaped, downloadable CSV", async () => {
    await request(app).post("/api/ingest").send(basePayload({ faultCode: 'Fault, with "quotes"' }));
    const res = await request(app).get("/api/alerts/export").set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/text\/csv/);
    expect(res.text).toContain('"Diagnostic fault raised: Fault, with ""quotes""."');
  });
});
