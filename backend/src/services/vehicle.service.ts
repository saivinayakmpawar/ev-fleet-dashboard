import { pool } from "../db/pool";
import { communicationStatus } from "./status.service";

interface VehicleRow {
  id: string;
  code: string;
  name: string;
  category: string;
  isSimulated: boolean;
  recordedAt: Date | null;
  receivedAt: Date | null;
  latitude: number | null;
  longitude: number | null;
  locationAt: Date | null;
  socPercent: number | null;
  batteryVoltage: number | null;
  batteryTempC: number | null;
  motorTempC: number | null;
  speedKph: number | null;
  odometerKm: number | null;
  chargingState: boolean | null;
  faultCode: string | null;
  operatingStatus: string | null;
}

export async function listFleet() {
  const { rows } = await pool.query<VehicleRow>(`
    SELECT v."id", v."code", v."name", v."category", v."isSimulated",
           lt."recordedAt", lt."receivedAt", lt."latitude", lt."longitude", lt."locationAt",
           lt."socPercent", lt."batteryVoltage", lt."batteryTempC", lt."motorTempC",
           lt."speedKph", lt."odometerKm", lt."chargingState", lt."faultCode", lt."operatingStatus"
    FROM "vehicles" v
    LEFT JOIN "latest_telemetry" lt ON lt."vehicleId" = v."id"
    ORDER BY v."code" ASC
  `);

  const { rows: alertCountRows } = await pool.query<{ vehicleId: string; count: string }>(`
    SELECT "vehicleId", COUNT(*)::text AS count
    FROM "alerts"
    WHERE "status" IN ('ACTIVE', 'ACKNOWLEDGED')
    GROUP BY "vehicleId"
  `);
  const alertCountByVehicle = new Map(alertCountRows.map((r) => [r.vehicleId, Number(r.count)]));

  const now = new Date();
  const result = rows.map((v) => {
    const comm = communicationStatus(v.receivedAt, now);
    return {
      id: v.id,
      code: v.code,
      name: v.name,
      category: v.category,
      isSimulated: v.isSimulated,
      communicationStatus: comm,
      operatingStatus: comm === "offline" ? "UNKNOWN" : v.operatingStatus ?? "UNKNOWN",
      activeAlertCount: alertCountByVehicle.get(v.id) ?? 0,
      telemetry: v.recordedAt
        ? {
            recordedAt: v.recordedAt,
            receivedAt: v.receivedAt,
            latitude: v.latitude,
            longitude: v.longitude,
            locationAt: v.locationAt,
            socPercent: v.socPercent,
            batteryVoltage: v.batteryVoltage,
            batteryTempC: v.batteryTempC,
            motorTempC: v.motorTempC,
            speedKph: v.speedKph,
            odometerKm: v.odometerKm,
            chargingState: v.chargingState,
            faultCode: v.faultCode,
          }
        : null,
    };
  });

  const total = result.length;
  const online = result.filter((v) => v.communicationStatus !== "offline").length;
  const offline = total - online;
  const moving = result.filter((v) => v.operatingStatus === "MOVING").length;

  const { rows: criticalRows } = await pool.query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM "alerts" WHERE "status" IN ('ACTIVE','ACKNOWLEDGED') AND "severity" = 'CRITICAL'`
  );
  const criticalAlerts = Number(criticalRows[0]?.count ?? 0);

  const socValues = result.map((v) => v.telemetry?.socPercent).filter((v): v is number => v != null);
  const avgSocPercent = socValues.length
    ? Number((socValues.reduce((a, b) => a + b, 0) / socValues.length).toFixed(1))
    : null;

  return {
    vehicles: result,
    summary: { total, online, offline, moving, criticalAlerts, avgSocPercent },
  };
}
