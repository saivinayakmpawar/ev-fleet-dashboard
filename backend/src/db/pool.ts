import { Pool, PoolClient, QueryResultRow } from "pg";
import { env } from "../config/env";

// Single shared connection pool for the process. Neon's pooled connection
// string works the same way as any standard Postgres connection string here.
export const pool = new Pool({
  connectionString: env.databaseUrl,
  max: 10,
  idleTimeoutMillis: 30_000,
});

pool.on("error", (err) => {
  // eslint-disable-next-line no-console
  console.error("Unexpected error on idle database client", err);
});

export type Queryable = Pool | PoolClient;

export async function query<T extends QueryResultRow = QueryResultRow>(
  client: Queryable,
  text: string,
  params: unknown[] = []
) {
  return client.query<T>(text, params);
}

// Runs `fn` inside a BEGIN/COMMIT transaction on a single checked-out client,
// rolling back on error. 
export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
