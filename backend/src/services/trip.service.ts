import { Queryable } from "../db/pool";
import { OperatingStatus, TripStatus } from "../types/enums";

interface TripUpdateInput {
  vehicleId: string;
  recordedAt: Date;
  latitude?: number | null;
  longitude?: number | null;
  odometerKm: number;
  previousOperatingStatus: OperatingStatus | null;
  newOperatingStatus: OperatingStatus;
}

// Trip detection from status transitions: a trip opens when a vehicle starts
// MOVING from a stopped/charging/unknown state, and closes when it stops
// moving again. Distance comes from the odometer delta (the only field that
// monotonically reflects distance travelled); duration from wall-clock time
// between the two telemetry readings. Both are clearly marked as estimated.
export async function updateTripState(client: Queryable, input: TripUpdateInput) {
  const wasMoving = input.previousOperatingStatus === OperatingStatus.MOVING;
  const isMoving = input.newOperatingStatus === OperatingStatus.MOVING;

  if (!wasMoving && isMoving) {
    const { rows: open } = await client.query<{ id: string }>(
      `SELECT "id" FROM "trips" WHERE "vehicleId" = $1 AND "status" = 'IN_PROGRESS' LIMIT 1`,
      [input.vehicleId]
    );
    if (open.length === 0) {
      await client.query(
        `INSERT INTO "trips" ("vehicleId", "startedAt", "status", "startLat", "startLon", "startOdometerKm", "isEstimated")
         VALUES ($1, $2, 'IN_PROGRESS', $3, $4, $5, true)`,
        [input.vehicleId, input.recordedAt, input.latitude ?? null, input.longitude ?? null, input.odometerKm]
      );
    }
    return;
  }

  if (wasMoving && !isMoving) {
    const { rows: open } = await client.query<{
      id: string;
      startedAt: Date;
      startOdometerKm: number | null;
    }>(
      `SELECT "id", "startedAt", "startOdometerKm" FROM "trips"
       WHERE "vehicleId" = $1 AND "status" = 'IN_PROGRESS'
       ORDER BY "startedAt" DESC LIMIT 1`,
      [input.vehicleId]
    );
    const openTrip = open[0];
    if (openTrip) {
      const durationSec = Math.max(
        0,
        Math.round((input.recordedAt.getTime() - new Date(openTrip.startedAt).getTime()) / 1000)
      );
      const distanceKm =
        openTrip.startOdometerKm != null
          ? Math.max(0, Number((input.odometerKm - openTrip.startOdometerKm).toFixed(2)))
          : null;

      await client.query(
        `UPDATE "trips"
         SET "endedAt" = $1, "status" = 'COMPLETED', "endLat" = $2, "endLon" = $3,
             "endOdometerKm" = $4, "distanceKm" = $5, "durationSec" = $6, "isEstimated" = true,
             "updatedAt" = now()
         WHERE "id" = $7`,
        [
          input.recordedAt,
          input.latitude ?? null,
          input.longitude ?? null,
          input.odometerKm,
          distanceKm,
          durationSec,
          openTrip.id,
        ]
      );
    }
  }
}

export { TripStatus };
