import { Request, Response } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { pool } from "../db/pool";
import { ApiError } from "../utils/ApiError";
import * as vehicleService from "../services/vehicle.service";
import { toCsv } from "../services/csv.service";

export const getFleet = asyncHandler(async (_req: Request, res: Response) => {
  const data = await vehicleService.listFleet();
  res.json({ ok: true, data });
});

export const listVehicles = asyncHandler(async (_req: Request, res: Response) => {
  const { rows } = await pool.query(`SELECT * FROM "vehicles" ORDER BY "code" ASC`);
  res.json({ ok: true, data: rows });
});

export const createVehicle = asyncHandler(async (req: Request, res: Response) => {
  const { rows: existingRows } = await pool.query(`SELECT "id" FROM "vehicles" WHERE "code" = $1`, [req.body.code]);
  if (existingRows[0]) throw ApiError.conflict(`A vehicle with code "${req.body.code}" already exists`);

  const { rows } = await pool.query(
    `INSERT INTO "vehicles" ("code", "name", "category", "isSimulated") VALUES ($1, $2, $3, $4) RETURNING *`,
    [req.body.code, req.body.name, req.body.category, req.body.isSimulated]
  );
  res.status(201).json({ ok: true, data: rows[0] });
});

export const getVehicleDetail = asyncHandler(async (req: Request, res: Response) => {
  const { rows } = await pool.query(
    `SELECT v.*,
       row_to_json(lt.*) AS "latestTelemetry"
     FROM "vehicles" v
     LEFT JOIN "latest_telemetry" lt ON lt."vehicleId" = v."id"
     WHERE v."id" = $1`,
    [req.params.id]
  );
  const vehicle = rows[0];
  if (!vehicle) throw ApiError.notFound("Vehicle not found");
  res.json({ ok: true, data: vehicle });
});

export const getVehicleHistory = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { rows: vehicleRows } = await pool.query(`SELECT "id" FROM "vehicles" WHERE "id" = $1`, [id]);
  if (!vehicleRows[0]) throw ApiError.notFound("Vehicle not found");

  const { from, to, limit } = req.query as unknown as { from?: Date; to?: Date; limit: number };
  const { rows } = await pool.query(
    `SELECT * FROM "telemetry_readings"
     WHERE "vehicleId" = $1
       AND ($2::timestamptz IS NULL OR "recordedAt" >= $2)
       AND ($3::timestamptz IS NULL OR "recordedAt" <= $3)
     ORDER BY "recordedAt" ASC
     LIMIT $4`,
    [id, from ?? null, to ?? null, limit]
  );
  res.json({ ok: true, data: rows });
});

export const exportTelemetryCsv = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { rows: vehicleRows } = await pool.query<{ code: string }>(`SELECT "code" FROM "vehicles" WHERE "id" = $1`, [id]);
  const vehicle = vehicleRows[0];
  if (!vehicle) throw ApiError.notFound("Vehicle not found");

  const { from, to, limit } = req.query as unknown as { from?: Date; to?: Date; limit: number };
  const { rows } = await pool.query(
    `SELECT * FROM "telemetry_readings"
     WHERE "vehicleId" = $1
       AND ($2::timestamptz IS NULL OR "recordedAt" >= $2)
       AND ($3::timestamptz IS NULL OR "recordedAt" <= $3)
     ORDER BY "recordedAt" ASC
     LIMIT $4`,
    [id, from ?? null, to ?? null, limit]
  );

  const csv = toCsv(
    rows.map((r) => ({ ...r, recordedAt: new Date(r.recordedAt).toISOString() })),
    [
      { key: "recordedAt", header: "recorded_at_utc" },
      { key: "latitude", header: "latitude" },
      { key: "longitude", header: "longitude" },
      { key: "socPercent", header: "soc_percent" },
      { key: "batteryVoltage", header: "battery_voltage" },
      { key: "batteryTempC", header: "battery_temp_c" },
      { key: "motorTempC", header: "motor_temp_c" },
      { key: "speedKph", header: "speed_kph" },
      { key: "odometerKm", header: "odometer_km" },
      { key: "chargingState", header: "charging" },
      { key: "faultCode", header: "fault_code" },
    ]
  );

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${vehicle.code}-telemetry.csv"`);
  res.send(csv);
});
