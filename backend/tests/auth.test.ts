import { describe, it, expect, afterAll, beforeAll } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { resetDatabase, seedUsers, closePool } from "./helpers";

const app = createApp();

// A single pool teardown for the whole file: both describe blocks below
// share the same imported `pool` singleton, so closing it inside one
// block's afterAll would break the other block that runs afterwards.
afterAll(closePool);

describe("POST /api/auth/login", () => {
  beforeAll(async () => {
    await resetDatabase();
    await seedUsers();
  });

  it("logs in with correct admin credentials and returns a token + user", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "admin@test.local", password: "Admin123!" });
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(typeof res.body.data.token).toBe("string");
    expect(res.body.data.user).toMatchObject({ email: "admin@test.local", role: "ADMIN" });
    // Password hash must never be echoed back to the client.
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  it("rejects an incorrect password with 401", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "admin@test.local", password: "wrong-password" });
    expect(res.status).toBe(401);
    expect(res.body.ok).toBe(false);
  });

  it("rejects an unknown email with 401 (not a distinguishing 404)", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@test.local", password: "whatever123" });
    expect(res.status).toBe(401);
  });

  it("rejects a malformed email with a 400 validation error", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "not-an-email", password: "whatever123" });
    expect(res.status).toBe(400);
  });

  it("rejects a missing password with a 400 validation error", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "admin@test.local" });
    expect(res.status).toBe(400);
  });
});

describe("GET /api/auth/me and token-based access control", () => {
  let adminToken: string;
  let viewerToken: string;

  beforeAll(async () => {
    await resetDatabase();
    await seedUsers();
    const admin = await request(app).post("/api/auth/login").send({ email: "admin@test.local", password: "Admin123!" });
    const viewer = await request(app).post("/api/auth/login").send({ email: "viewer@test.local", password: "Viewer123!" });
    adminToken = admin.body.data.token;
    viewerToken = viewer.body.data.token;
  });

  it("returns 401 for a protected route with no Authorization header", async () => {
    const res = await request(app).get("/api/fleet");
    expect(res.status).toBe(401);
  });

  it("returns 401 for a protected route with a malformed token", async () => {
    const res = await request(app).get("/api/fleet").set("Authorization", "Bearer not-a-real-token");
    expect(res.status).toBe(401);
  });

  it("allows access to /api/fleet with a valid admin token", async () => {
    const res = await request(app).get("/api/fleet").set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });

  it("allows access to /api/fleet with a valid viewer token (read access)", async () => {
    const res = await request(app).get("/api/fleet").set("Authorization", `Bearer ${viewerToken}`);
    expect(res.status).toBe(200);
  });

  it("forbids a VIEWER from creating a vehicle (admin-only, server-enforced RBAC)", async () => {
    const res = await request(app)
      .post("/api/vehicles")
      .set("Authorization", `Bearer ${viewerToken}`)
      .send({ code: "RBAC-01", name: "RBAC Test Van", category: "DELIVERY_VAN" });
    expect(res.status).toBe(403);
  });

  it("allows an ADMIN to create a vehicle", async () => {
    const res = await request(app)
      .post("/api/vehicles")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ code: "RBAC-02", name: "RBAC Test Van 2", category: "DELIVERY_VAN" });
    expect(res.status).toBe(201);
    expect(res.body.data.code).toBe("RBAC-02");
  });

  it("forbids a VIEWER from listing users (admin-only route)", async () => {
    const res = await request(app).get("/api/users").set("Authorization", `Bearer ${viewerToken}`);
    expect(res.status).toBe(403);
  });

  it("forbids a VIEWER from acknowledging an alert", async () => {
    // No alert needs to exist for this to prove the point: RBAC middleware
    // runs before the controller ever looks the alert up.
    const res = await request(app)
      .post("/api/alerts/00000000-0000-0000-0000-000000000000/acknowledge")
      .set("Authorization", `Bearer ${viewerToken}`);
    expect(res.status).toBe(403);
  });
});
