/**
 * Seeds the database with demo vehicles and login users.
 *
 * Talks to Postgres directly through `pg`.
 */
import "../src/config/env";
import bcrypt from "bcryptjs";
import { pool } from "../src/db/pool";
import { Role, VehicleCategory } from "../src/types/enums";

const VEHICLES: { code: string; name: string; category: VehicleCategory }[] = [
  { code: "EV-01", name: "Cargo 3W 01", category: VehicleCategory.DELIVERY_VAN },
  { code: "EV-02", name: "Cargo 3W 02", category: VehicleCategory.DELIVERY_VAN },
  { code: "EV-03", name: "Cargo 3W 03", category: VehicleCategory.CARGO_TRUCK },
  { code: "EV-04", name: "Cargo 3W 04", category: VehicleCategory.CARGO_TRUCK },
  { code: "EV-05", name: "Utility 3W 01", category: VehicleCategory.UTILITY_VEHICLE },
  { code: "EV-06", name: "Utility 3W 02", category: VehicleCategory.UTILITY_VEHICLE },
  { code: "EV-07", name: "Passenger 3W 01", category: VehicleCategory.CARGO_VEHICLE },
  { code: "EV-08", name: "Passenger 3W 02", category: VehicleCategory.DELIVERY_VAN },
];

const USERS = [
  { email: "admin@fleetdemo.local", password: process.env.ADMIN_PASSWORD ?? "Admin123!", name: "Fleet Administrator", role: Role.ADMIN },
  { email: "viewer@fleetdemo.local", password: process.env.VIEWER_PASSWORD ?? "Viewer123!", name: "Fleet Engineer", role: Role.VIEWER },
];

async function main() {
  console.log("Seeding database...");

  for (const v of VEHICLES) {
    await pool.query(
      `INSERT INTO "vehicles" ("code", "name", "category", "isSimulated")
       VALUES ($1, $2, $3, true)
       ON CONFLICT ("code") DO UPDATE SET "name" = EXCLUDED."name", "category" = EXCLUDED."category"`,
      [v.code, v.name, v.category]
    );
  }
  console.log(`Upserted ${VEHICLES.length} vehicles.`);

  for (const u of USERS) {
    const passwordHash = await bcrypt.hash(u.password, 12);
    await pool.query(
      `INSERT INTO "users" ("email", "name", "role", "passwordHash")
       VALUES ($1, $2, $3, $4)
       ON CONFLICT ("email") DO UPDATE SET "name" = EXCLUDED."name", "role" = EXCLUDED."role"`,
      [u.email, u.name, u.role, passwordHash]
    );
  }
  console.log("Seeded users:");
  for (const u of USERS) {
    console.log(`  ${u.role.padEnd(7)} ${u.email}  (password: ${u.password})`);
  }
  console.log("Change these passwords before any real deployment.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });

