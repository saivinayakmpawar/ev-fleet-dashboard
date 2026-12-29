import bcrypt from "bcryptjs";
import { pool } from "../src/db/pool";
import { Role, VehicleCategory } from "../src/types/enums";

/** Wipes every table the tests touch, in FK-safe order. Runs between tests
 * so each test starts from a known, empty state regardless of test order. */
export async function resetDatabase() {
  await pool.query(`TRUNCATE TABLE "alerts", "trips", "telemetry_readings", "latest_telemetry", "vehicles", "users" RESTART IDENTITY CASCADE`);
}

export async function seedUsers() {
  const adminHash = await bcrypt.hash("Admin123!", 10);
  const viewerHash = await bcrypt.hash("Viewer123!", 10);
  await pool.query(
    `INSERT INTO "users" ("email", "name", "role", "passwordHash") VALUES
     ('admin@test.local', 'Test Admin', '${Role.ADMIN}', $1),
     ('viewer@test.local', 'Test Viewer', '${Role.VIEWER}', $2)`,
    [adminHash, viewerHash]
  );
}

export async function seedVehicle(code = "TEST-01", category: VehicleCategory = VehicleCategory.DELIVERY_VAN) {
  const { rows } = await pool.query<{ id: string }>(
    `INSERT INTO "vehicles" ("code", "name", "category", "isSimulated") VALUES ($1, $2, $3, true) RETURNING "id"`,
    [code, `Test Vehicle ${code}`, category]
  );
  return rows[0].id;
}

export async function closePool() {
  await pool.end();
}
