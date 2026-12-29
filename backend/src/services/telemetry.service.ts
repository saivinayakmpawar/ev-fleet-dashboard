import { pool, withTransaction } from "../db/pool";
import { AlertSeverity, AlertType, OperatingStatus } from "../types/enums";
import { ApiError } from "../utils/ApiError";
import { TelemetryIngestInput } from "../validation/telemetry.schema";
import { deriveOperatingStatus } from "./status.service";
import { evaluateAlertConditions } from "./alert.service";
import { updateTripState } from "./trip.service";
import { thresholds } from "../config/thresholds";

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

interface VehicleRow {
  id: string;
  code: string;
}

interface LatestTelemetryRow {
  recordedAt: Date;
  latitude: number | null;
  longitude: number | null;
  operatingStatus: string;
}

// Accepts one validated telemetry reading: persists it (latest + history),
// evaluates alert rules, updates trip state, and flags implausible GPS jumps
// as abnormal telemetry rather than silently accepting them.
export async function ingestTelemetry(input: TelemetryIngestInput) {
  const { rows: vehicleRows } = await pool.query<VehicleRow>(
    `SELECT "id", "code" FROM "vehicles" WHERE "code" = $1`,
    [input.vehicleCode]
  );
  const vehicle = vehicleRows[0];
  if (!vehicle) {
    throw ApiError.badRequest(
      `Unknown vehicle identifier "${input.vehicleCode}". Register the vehicle before sending telemetry for it.`
    );
  }

  const recordedAt = new Date(input.recordedAt * 1000);
  const { rows: previousRows } = await pool.query<LatestTelemetryRow>(
    `SELECT "recordedAt", "latitude", "longitude", "operatingStatus" FROM "latest_telemetry" WHERE "vehicleId" = $1`,
    [vehicle.id]
  );
  const previous = previousRows[0];

  if (previous && recordedAt.getTime() < new Date(previous.recordedAt).getTime()) {
    throw ApiError.badRequest("recordedAt is older than the vehicle's last known reading");
  }

  const newOperatingStatus = deriveOperatingStatus({
    speedKph: input.speedKph,
    chargingState: input.chargingState,
    faultCode: input.faultCode,
  });

  let abnormalJumpKm: number | null = null;
  if (previous?.latitude != null && previous?.longitude != null && input.latitude != null && input.longitude != null) {
    const jump = haversineKm(previous.latitude, previous.longitude, input.latitude, input.longitude);
    const elapsedHours = Math.max(
      1 / 3600,
      (recordedAt.getTime() - new Date(previous.recordedAt).getTime()) / 3_600_000
    );
    const impliedSpeed = jump / elapsedHours;
    if (jump > thresholds.maxPlausibleJumpKm && impliedSpeed > 200) {
      abnormalJumpKm = Number(jump.toFixed(2));
    }
  }

  await withTransaction(async (client) => {
    await client.query(
      `INSERT INTO "latest_telemetry"
         ("vehicleId", "recordedAt", "receivedAt", "latitude", "longitude", "locationAt",
          "socPercent", "batteryVoltage", "batteryTempC", "motorTempC", "speedKph", "odometerKm",
          "chargingState", "faultCode", "operatingStatus")
       VALUES ($1, $2, now(), $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       ON CONFLICT ("vehicleId") DO UPDATE SET
         "recordedAt" = EXCLUDED."recordedAt",
         "receivedAt" = now(),
         "latitude" = COALESCE(EXCLUDED."latitude", "latest_telemetry"."latitude"),
         "longitude" = COALESCE(EXCLUDED."longitude", "latest_telemetry"."longitude"),
         "locationAt" = COALESCE(EXCLUDED."locationAt", "latest_telemetry"."locationAt"),
         "socPercent" = EXCLUDED."socPercent",
         "batteryVoltage" = EXCLUDED."batteryVoltage",
         "batteryTempC" = EXCLUDED."batteryTempC",
         "motorTempC" = EXCLUDED."motorTempC",
         "speedKph" = EXCLUDED."speedKph",
         "odometerKm" = EXCLUDED."odometerKm",
         "chargingState" = EXCLUDED."chargingState",
         "faultCode" = EXCLUDED."faultCode",
         "operatingStatus" = EXCLUDED."operatingStatus",
         "updatedAt" = now()`,
      [
        vehicle.id,
        recordedAt,
        input.latitude ?? null,
        input.longitude ?? null,
        input.latitude != null ? recordedAt : null,
        input.socPercent,
        input.batteryVoltage ?? null,
        input.batteryTempC ?? null,
        input.motorTempC ?? null,
        input.speedKph,
        input.odometerKm,
        input.chargingState,
        input.faultCode ?? null,
        newOperatingStatus,
      ]
    );

    await client.query(
      `INSERT INTO "telemetry_readings"
         ("vehicleId", "recordedAt", "latitude", "longitude", "socPercent", "batteryVoltage",
          "batteryTempC", "motorTempC", "speedKph", "odometerKm", "chargingState", "faultCode")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [
        vehicle.id,
        recordedAt,
        input.latitude ?? null,
        input.longitude ?? null,
        input.socPercent,
        input.batteryVoltage ?? null,
        input.batteryTempC ?? null,
        input.motorTempC ?? null,
        input.speedKph,
        input.odometerKm,
        input.chargingState,
        input.faultCode ?? null,
      ]
    );

    await evaluateAlertConditions(client, {
      vehicleId: vehicle.id,
      socPercent: input.socPercent,
      chargingState: input.chargingState,
      batteryTempC: input.batteryTempC,
      motorTempC: input.motorTempC,
      faultCode: input.faultCode,
    });

    if (abnormalJumpKm != null) {
      const { rows: existing } = await client.query(
        `SELECT "id" FROM "alerts" WHERE "vehicleId" = $1 AND "conditionKey" = 'ABNORMAL_TELEMETRY' AND "status" = 'ACTIVE'`,
        [vehicle.id]
      );
      if (existing.length === 0) {
        await client.query(
          `INSERT INTO "alerts" ("vehicleId", "type", "severity", "description", "conditionKey", "status")
           VALUES ($1, $2, $3, $4, 'ABNORMAL_TELEMETRY', 'ACTIVE')`,
          [
            vehicle.id,
            AlertType.ABNORMAL_TELEMETRY,
            AlertSeverity.WARNING,
            `Implausible position jump of ${abnormalJumpKm} km detected; reading flagged rather than trusted.`,
          ]
        );
      }
    }

    await updateTripState(client, {
      vehicleId: vehicle.id,
      recordedAt,
      latitude: input.latitude,
      longitude: input.longitude,
      odometerKm: input.odometerKm,
      previousOperatingStatus: (previous?.operatingStatus as OperatingStatus | undefined) ?? null,
      newOperatingStatus,
    });
  });

  return { vehicleId: vehicle.id, operatingStatus: newOperatingStatus, abnormalJumpKm };
}
