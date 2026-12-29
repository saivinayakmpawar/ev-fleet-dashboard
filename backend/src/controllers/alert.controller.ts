import { Request, Response } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { pool } from "../db/pool";
import { ApiError } from "../utils/ApiError";
import { AlertStatus } from "../types/enums";
import { toCsv } from "../services/csv.service";

interface AlertFilters {
  vehicleId?: string;
  severity?: string;
  status?: string;
  from?: Date;
  to?: Date;
}

function buildWhere(q: AlertFilters) {
  const clauses: string[] = [];
  const params: unknown[] = [];
  let i = 1;

  if (q.vehicleId) {
    clauses.push(`a."vehicleId" = $${i++}`);
    params.push(q.vehicleId);
  }
  if (q.severity) {
    clauses.push(`a."severity" = $${i++}`);
    params.push(q.severity);
  }
  if (q.status) {
    clauses.push(`a."status" = $${i++}`);
    params.push(q.status);
  }
  if (q.from) {
    clauses.push(`a."createdAt" >= $${i++}`);
    params.push(q.from);
  }
  if (q.to) {
    clauses.push(`a."createdAt" <= $${i++}`);
    params.push(q.to);
  }

  return { where: clauses.length ? `WHERE ${clauses.join(" AND ")}` : "", params, next: i };
}

export const listAlerts = asyncHandler(async (req: Request, res: Response) => {
  const q = req.query as unknown as AlertFilters & { page: number; pageSize: number };
  const { where, params, next } = buildWhere(q);

  const { rows } = await pool.query(
    `SELECT a.*, v."code" AS "vehicleCode", v."name" AS "vehicleName"
     FROM "alerts" a JOIN "vehicles" v ON v."id" = a."vehicleId"
     ${where}
     ORDER BY a."createdAt" DESC
     LIMIT $${next} OFFSET $${next + 1}`,
    [...params, q.pageSize, (q.page - 1) * q.pageSize]
  );
  const { rows: countRows } = await pool.query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM "alerts" a ${where}`,
    params
  );

  res.json({ ok: true, data: rows, meta: { page: q.page, pageSize: q.pageSize, total: Number(countRows[0].count) } });
});

export const acknowledgeAlert = asyncHandler(async (req: Request, res: Response) => {
  const { rows } = await pool.query(`SELECT * FROM "alerts" WHERE "id" = $1`, [req.params.id]);
  const alert = rows[0];
  if (!alert) throw ApiError.notFound("Alert not found");
  if (alert.status !== AlertStatus.ACTIVE) {
    throw ApiError.badRequest(`Cannot acknowledge an alert with status ${alert.status}`);
  }
  const { rows: updated } = await pool.query(
    `UPDATE "alerts" SET "status" = 'ACKNOWLEDGED', "acknowledgedAt" = now(), "acknowledgedBy" = $1 WHERE "id" = $2 RETURNING *`,
    [req.user!.id, alert.id]
  );
  res.json({ ok: true, data: updated[0] });
});

export const resolveAlert = asyncHandler(async (req: Request, res: Response) => {
  const { rows } = await pool.query(`SELECT * FROM "alerts" WHERE "id" = $1`, [req.params.id]);
  const alert = rows[0];
  if (!alert) throw ApiError.notFound("Alert not found");
  if (alert.status === AlertStatus.RESOLVED) {
    throw ApiError.badRequest("Alert is already resolved");
  }
  const { rows: updated } = await pool.query(
    `UPDATE "alerts" SET "status" = 'RESOLVED', "resolvedAt" = now(), "resolvedBy" = $1 WHERE "id" = $2 RETURNING *`,
    [req.user!.id, alert.id]
  );
  res.json({ ok: true, data: updated[0] });
});

export const exportAlertsCsv = asyncHandler(async (req: Request, res: Response) => {
  const q = req.query as unknown as AlertFilters;
  const { where, params } = buildWhere(q);

  const { rows } = await pool.query(
    `SELECT a.*, v."code" AS "vehicleCode"
     FROM "alerts" a JOIN "vehicles" v ON v."id" = a."vehicleId"
     ${where}
     ORDER BY a."createdAt" DESC
     LIMIT 10000`,
    params
  );

  const csv = toCsv(
    rows.map((a) => ({
      ...a,
      createdAt: new Date(a.createdAt).toISOString(),
      acknowledgedAt: a.acknowledgedAt ? new Date(a.acknowledgedAt).toISOString() : "",
      resolvedAt: a.resolvedAt ? new Date(a.resolvedAt).toISOString() : "",
    })),
    [
      { key: "id", header: "alert_id" },
      { key: "vehicleCode", header: "vehicle" },
      { key: "type", header: "type" },
      { key: "severity", header: "severity" },
      { key: "status", header: "status" },
      { key: "description", header: "description" },
      { key: "createdAt", header: "created_at_utc" },
      { key: "acknowledgedAt", header: "acknowledged_at_utc" },
      { key: "resolvedAt", header: "resolved_at_utc" },
    ]
  );

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="alerts-export.csv"`);
  res.send(csv);
});
