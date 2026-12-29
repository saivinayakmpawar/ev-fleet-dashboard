import { Request, Response } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { pool } from "../db/pool";
import { toCsv } from "../services/csv.service";

interface TripFilters {
  vehicleId?: string;
  from?: Date;
  to?: Date;
}

function buildWhere(q: TripFilters) {
  const clauses: string[] = [];
  const params: unknown[] = [];
  let i = 1;

  if (q.vehicleId) {
    clauses.push(`t."vehicleId" = $${i++}`);
    params.push(q.vehicleId);
  }
  if (q.from) {
    clauses.push(`t."startedAt" >= $${i++}`);
    params.push(q.from);
  }
  if (q.to) {
    clauses.push(`t."startedAt" <= $${i++}`);
    params.push(q.to);
  }

  return { where: clauses.length ? `WHERE ${clauses.join(" AND ")}` : "", params, next: i };
}

export const listTrips = asyncHandler(async (req: Request, res: Response) => {
  const q = req.query as unknown as TripFilters & { page: number; pageSize: number };
  const { where, params, next } = buildWhere(q);

  const { rows } = await pool.query(
    `SELECT t.*, v."code" AS "vehicleCode", v."name" AS "vehicleName"
     FROM "trips" t JOIN "vehicles" v ON v."id" = t."vehicleId"
     ${where}
     ORDER BY t."startedAt" DESC
     LIMIT $${next} OFFSET $${next + 1}`,
    [...params, q.pageSize, (q.page - 1) * q.pageSize]
  );
  const { rows: countRows } = await pool.query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM "trips" t ${where}`,
    params
  );

  res.json({ ok: true, data: rows, meta: { page: q.page, pageSize: q.pageSize, total: Number(countRows[0].count) } });
});

export const exportTripsCsv = asyncHandler(async (req: Request, res: Response) => {
  const q = req.query as unknown as TripFilters;
  const { where, params } = buildWhere(q);

  const { rows } = await pool.query(
    `SELECT t.*, v."code" AS "vehicleCode"
     FROM "trips" t JOIN "vehicles" v ON v."id" = t."vehicleId"
     ${where}
     ORDER BY t."startedAt" DESC
     LIMIT 10000`,
    params
  );

  const csv = toCsv(
    rows.map((t) => ({
      ...t,
      startedAt: new Date(t.startedAt).toISOString(),
      endedAt: t.endedAt ? new Date(t.endedAt).toISOString() : "",
    })),
    [
      { key: "id", header: "trip_id" },
      { key: "vehicleCode", header: "vehicle" },
      { key: "status", header: "status" },
      { key: "startedAt", header: "started_at_utc" },
      { key: "endedAt", header: "ended_at_utc" },
      { key: "distanceKm", header: "distance_km_estimated" },
      { key: "durationSec", header: "duration_sec" },
    ]
  );

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="trips-export.csv"`);
  res.send(csv);
});
