import { describe, it, expect, beforeEach, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { resetDatabase, seedUsers, seedVehicle, closePool } from "./helpers";

const app = createApp();

// Single pool teardown for the whole file: both describe blocks below share
// the same imported `pool` singleton.
afterAll(closePool);

async function loginAsAdmin() {
  const res = await request(app).post("/api/auth/login").send({ email: "admin@test.local", password: "Admin123!" });
  return res.body.data.token as string;
}

describe("Vehicle & fleet endpoints", () => {
  let adminToken: string;

  beforeEach(async () => {
    await resetDatabase();
    await seedUsers();
    await seedVehicle("TEST-01");
    await seedVehicle("TEST-02");
    adminToken = await loginAsAdmin();
  });

  it("GET /api/fleet returns fleet summary counts matching seeded vehicles", async () => {
    const res = await request(app).get("/api/fleet").set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.summary.total).toBe(2);
  });

  it("GET /api/vehicles lists all vehicles ordered by code", async () => {
    const res = await request(app).get("/api/vehicles").set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.map((v: { code: string }) => v.code)).toEqual(["TEST-01", "TEST-02"]);
  });

  it("GET /api/vehicles/:id 404s for a vehicle that doesn't exist", async () => {
    const res = await request(app)
      .get("/api/vehicles/00000000-0000-0000-0000-000000000000")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(404);
  });

  it("POST /api/vehicles rejects a duplicate vehicle code with 409", async () => {
    const res = await request(app)
      .post("/api/vehicles")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ code: "TEST-01", name: "Duplicate", category: "DELIVERY_VAN" });
    expect(res.status).toBe(409);
  });

  it("POST /api/vehicles rejects an invalid code (bad characters) with 400", async () => {
    const res = await request(app)
      .post("/api/vehicles")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ code: "bad code!", name: "Bad", category: "DELIVERY_VAN" });
    expect(res.status).toBe(400);
  });

  it("POST /api/vehicles rejects an invalid category enum with 400", async () => {
    const res = await request(app)
      .post("/api/vehicles")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ code: "NEW-01", name: "New", category: "SPACESHIP" });
    expect(res.status).toBe(400);
  });
});

describe("User management (admin-only)", () => {
  let adminToken: string;

  beforeEach(async () => {
    await resetDatabase();
    await seedUsers();
    adminToken = await loginAsAdmin();
  });

  it("creates a new user and never returns the password hash", async () => {
    const res = await request(app)
      .post("/api/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ email: "newviewer@test.local", password: "SecurePass123!", name: "New Viewer", role: "VIEWER" });
    expect(res.status).toBe(201);
    expect(res.body.data.passwordHash).toBeUndefined();
  });

  it("rejects a password under 8 characters with 400", async () => {
    const res = await request(app)
      .post("/api/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ email: "short@test.local", password: "short", name: "Short", role: "VIEWER" });
    expect(res.status).toBe(400);
  });

  it("rejects a duplicate email with 409", async () => {
    const res = await request(app)
      .post("/api/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ email: "admin@test.local", password: "SecurePass123!", name: "Dup", role: "VIEWER" });
    expect(res.status).toBe(409);
  });
});
