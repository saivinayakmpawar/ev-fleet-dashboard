import { Queryable, pool } from "../db/pool";
import { AlertSeverity, AlertStatus, AlertType } from "../types/enums";
import { thresholds } from "../config/thresholds";
import { logger } from "../utils/logger";

interface ConditionInput {
  vehicleId: string;
  socPercent: number;
  chargingState: boolean;
  batteryTempC?: number | null;
  motorTempC?: number | null;
  faultCode?: string | null;
}

interface Condition {
  key: string;
  type: AlertType;
  severity: AlertSeverity;
  description: string;
}

function activeConditions(input: ConditionInput): Condition[] {
  const conds: Condition[] = [];

  if (input.socPercent < thresholds.lowBatterySocPercent && !input.chargingState) {
    conds.push({
      key: "LOW_BATTERY",
      type: AlertType.LOW_BATTERY,
      severity: AlertSeverity.WARNING,
      description: `State of charge is ${input.socPercent.toFixed(0)}% and the vehicle is not charging (threshold: ${thresholds.lowBatterySocPercent}%).`,
    });
  }

  if (input.batteryTempC != null && input.batteryTempC > thresholds.highBatteryTempC) {
    conds.push({
      key: "HIGH_BATTERY_TEMP",
      type: AlertType.HIGH_BATTERY_TEMP,
      severity: AlertSeverity.CRITICAL,
      description: `Battery pack temperature is ${input.batteryTempC.toFixed(0)}°C (threshold: ${thresholds.highBatteryTempC}°C).`,
    });
  }

  if (input.motorTempC != null && input.motorTempC > thresholds.highMotorTempC) {
    conds.push({
      key: "HIGH_MOTOR_TEMP",
      type: AlertType.HIGH_MOTOR_TEMP,
      severity: AlertSeverity.CRITICAL,
      description: `Motor temperature is ${input.motorTempC.toFixed(0)}°C (threshold: ${thresholds.highMotorTempC}°C).`,
    });
  }

  if (input.faultCode) {
    conds.push({
      key: `DIAGNOSTIC_FAULT:${input.faultCode}`,
      type: AlertType.DIAGNOSTIC_FAULT,
      severity: AlertSeverity.CRITICAL,
      description: `Diagnostic fault raised: ${input.faultCode}.`,
    });
  }

  return conds;
}

async function createAlert(
  client: Queryable,
  vehicleId: string,
  type: AlertType,
  severity: AlertSeverity,
  description: string,
  conditionKey: string
) {
  await client.query(
    `INSERT INTO "alerts" ("vehicleId", "type", "severity", "description", "conditionKey", "status")
     VALUES ($1, $2, $3, $4, $5, 'ACTIVE')`,
    [vehicleId, type, severity, description, conditionKey]
  );
}

// Evaluates alert conditions for one telemetry reading: opens a new alert for
// any newly-true condition (unless one is already active for it, which
// prevents duplicate alerts for a continuing condition), and auto-resolves
// alerts whose condition is no longer true.
export async function evaluateAlertConditions(client: Queryable, input: ConditionInput) {
  const conds = activeConditions(input);
  const condKeys = new Set(conds.map((c) => c.key));

  const { rows: existingActive } = await client.query<{ id: string; conditionKey: string }>(
    `SELECT "id", "conditionKey" FROM "alerts" WHERE "vehicleId" = $1 AND "status" IN ('ACTIVE','ACKNOWLEDGED')`,
    [input.vehicleId]
  );
  const existingKeys = new Set(existingActive.map((a) => a.conditionKey));

  for (const cond of conds) {
    if (!existingKeys.has(cond.key)) {
      await createAlert(client, input.vehicleId, cond.type, cond.severity, cond.description, cond.key);
      logger.info("Alert raised", { vehicleId: input.vehicleId, key: cond.key });
    }
  }

  for (const existing of existingActive) {
    // Position-jump alerts stay open until someone acknowledges or resolves them.
    if (existing.conditionKey === "ABNORMAL_TELEMETRY") continue;
    if (!condKeys.has(existing.conditionKey)) {
      await client.query(
        `UPDATE "alerts" SET "status" = 'RESOLVED', "resolvedAt" = now() WHERE "id" = $1`,
        [existing.id]
      );
      logger.info("Alert auto-resolved", { vehicleId: input.vehicleId, key: existing.conditionKey });
    }
  }
}

// Periodic sweep for vehicles that have stopped sending telemetry altogether.
// Telemetry-driven conditions only fire on ingest, but "went silent" needs a
// background check since no event occurs when a vehicle simply stops talking.
export async function sweepOfflineVehicles(offlineAfterSeconds: number) {
  const cutoffParam = `${offlineAfterSeconds} seconds`;

  const { rows: silent } = await pool.query<{ vehicleId: string }>(
    `SELECT "vehicleId" FROM "latest_telemetry" WHERE "receivedAt" < now() - $1::interval`,
    [cutoffParam]
  );
  const { rows: recent } = await pool.query<{ vehicleId: string }>(
    `SELECT "vehicleId" FROM "latest_telemetry" WHERE "receivedAt" >= now() - $1::interval`,
    [cutoffParam]
  );

  for (const { vehicleId } of silent) {
    const { rows: existing } = await pool.query(
      `SELECT "id" FROM "alerts" WHERE "vehicleId" = $1 AND "conditionKey" = 'VEHICLE_OFFLINE' AND "status" IN ('ACTIVE','ACKNOWLEDGED')`,
      [vehicleId]
    );
    if (existing.length === 0) {
      await createAlert(
        pool,
        vehicleId,
        AlertType.VEHICLE_OFFLINE,
        AlertSeverity.WARNING,
        `Vehicle has not reported telemetry in over ${offlineAfterSeconds} seconds.`,
        "VEHICLE_OFFLINE"
      );
    }
  }

  for (const { vehicleId } of recent) {
    const { rows: existing } = await pool.query<{ id: string }>(
      `SELECT "id" FROM "alerts" WHERE "vehicleId" = $1 AND "conditionKey" = 'VEHICLE_OFFLINE' AND "status" IN ('ACTIVE','ACKNOWLEDGED')`,
      [vehicleId]
    );
    for (const row of existing) {
      await pool.query(`UPDATE "alerts" SET "status" = 'RESOLVED', "resolvedAt" = now() WHERE "id" = $1`, [row.id]);
    }
  }
}
