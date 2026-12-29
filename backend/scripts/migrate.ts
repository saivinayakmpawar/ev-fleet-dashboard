/**
 * Minimal migration runner.
 *
 * Applies the SQL files under prisma/migrations/*&#47;migration.sql, in
 * directory-name order, tracking what has already run in a
 * "_migrations" table.
 */
import fs from "fs";
import path from "path";
import "../src/config/env";
import { pool } from "../src/db/pool";

const MIGRATIONS_DIR = path.resolve(__dirname, "../prisma/migrations");

async function ensureMigrationsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS "_migrations" (
      "name" TEXT PRIMARY KEY,
      "appliedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
}

async function appliedMigrations(): Promise<Set<string>> {
  const { rows } = await pool.query<{ name: string }>(`SELECT "name" FROM "_migrations"`);
  return new Set(rows.map((r) => r.name));
}

async function main() {
  await ensureMigrationsTable();
  const applied = await appliedMigrations();

  const dirs = fs
    .readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  let ranCount = 0;
  for (const dir of dirs) {
    if (applied.has(dir)) continue;
    const sqlPath = path.join(MIGRATIONS_DIR, dir, "migration.sql");
    if (!fs.existsSync(sqlPath)) continue;

    const sql = fs.readFileSync(sqlPath, "utf-8");
    console.log(`Applying migration: ${dir}`);
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(sql);
      await client.query(`INSERT INTO "_migrations" ("name") VALUES ($1)`, [dir]);
      await client.query("COMMIT");
      ranCount++;
    } catch (err) {
      await client.query("ROLLBACK");
      throw new Error(`Migration ${dir} failed: ${(err as Error).message}`);
    } finally {
      client.release();
    }
  }

  console.log(ranCount === 0 ? "Database is up to date, no migrations to apply." : `Applied ${ranCount} migration(s).`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => pool.end());
