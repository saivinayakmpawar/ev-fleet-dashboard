-- Initial schema for the EV Fleet Telematics Dashboard.
-- Matches the data model in prisma/schema.prisma.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE "Role" AS ENUM ('ADMIN', 'VIEWER');
CREATE TYPE "VehicleCategory" AS ENUM ('DELIVERY_VAN', 'CARGO_TRUCK', 'UTILITY_VEHICLE', 'CARGO_VEHICLE');
CREATE TYPE "OperatingStatus" AS ENUM ('MOVING', 'STOPPED', 'CHARGING', 'FAULTED', 'UNKNOWN');
CREATE TYPE "AlertType" AS ENUM ('LOW_BATTERY', 'HIGH_BATTERY_TEMP', 'HIGH_MOTOR_TEMP', 'VEHICLE_OFFLINE', 'ABNORMAL_TELEMETRY', 'DIAGNOSTIC_FAULT');
CREATE TYPE "AlertSeverity" AS ENUM ('INFO', 'WARNING', 'CRITICAL');
CREATE TYPE "AlertStatus" AS ENUM ('ACTIVE', 'ACKNOWLEDGED', 'RESOLVED');
CREATE TYPE "TripStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED', 'ESTIMATED');

CREATE TABLE "users" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "email" TEXT NOT NULL UNIQUE,
  "passwordHash" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "role" "Role" NOT NULL DEFAULT 'VIEWER',
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "vehicles" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "code" TEXT NOT NULL UNIQUE,
  "name" TEXT NOT NULL,
  "category" "VehicleCategory" NOT NULL DEFAULT 'DELIVERY_VAN',
  "isSimulated" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "latest_telemetry" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "vehicleId" UUID NOT NULL UNIQUE REFERENCES "vehicles"("id") ON DELETE CASCADE,
  "recordedAt" TIMESTAMPTZ NOT NULL,
  "receivedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "latitude" DOUBLE PRECISION,
  "longitude" DOUBLE PRECISION,
  "locationAt" TIMESTAMPTZ,
  "socPercent" DOUBLE PRECISION NOT NULL,
  "batteryVoltage" DOUBLE PRECISION,
  "batteryTempC" DOUBLE PRECISION,
  "motorTempC" DOUBLE PRECISION,
  "speedKph" DOUBLE PRECISION NOT NULL,
  "odometerKm" DOUBLE PRECISION NOT NULL,
  "chargingState" BOOLEAN NOT NULL DEFAULT false,
  "faultCode" TEXT,
  "operatingStatus" "OperatingStatus" NOT NULL DEFAULT 'UNKNOWN',
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "telemetry_readings" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "vehicleId" UUID NOT NULL REFERENCES "vehicles"("id") ON DELETE CASCADE,
  "recordedAt" TIMESTAMPTZ NOT NULL,
  "receivedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "latitude" DOUBLE PRECISION,
  "longitude" DOUBLE PRECISION,
  "socPercent" DOUBLE PRECISION NOT NULL,
  "batteryVoltage" DOUBLE PRECISION,
  "batteryTempC" DOUBLE PRECISION,
  "motorTempC" DOUBLE PRECISION,
  "speedKph" DOUBLE PRECISION NOT NULL,
  "odometerKm" DOUBLE PRECISION NOT NULL,
  "chargingState" BOOLEAN NOT NULL DEFAULT false,
  "faultCode" TEXT
);
CREATE INDEX "telemetry_readings_vehicleId_recordedAt_idx" ON "telemetry_readings" ("vehicleId", "recordedAt");

CREATE TABLE "alerts" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "vehicleId" UUID NOT NULL REFERENCES "vehicles"("id") ON DELETE CASCADE,
  "type" "AlertType" NOT NULL,
  "severity" "AlertSeverity" NOT NULL,
  "description" TEXT NOT NULL,
  "status" "AlertStatus" NOT NULL DEFAULT 'ACTIVE',
  "conditionKey" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "acknowledgedAt" TIMESTAMPTZ,
  "acknowledgedBy" UUID REFERENCES "users"("id"),
  "resolvedAt" TIMESTAMPTZ,
  "resolvedBy" UUID REFERENCES "users"("id")
);
CREATE INDEX "alerts_vehicleId_status_idx" ON "alerts" ("vehicleId", "status");
CREATE INDEX "alerts_vehicleId_conditionKey_status_idx" ON "alerts" ("vehicleId", "conditionKey", "status");

CREATE TABLE "trips" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "vehicleId" UUID NOT NULL REFERENCES "vehicles"("id") ON DELETE CASCADE,
  "startedAt" TIMESTAMPTZ NOT NULL,
  "endedAt" TIMESTAMPTZ,
  "status" "TripStatus" NOT NULL DEFAULT 'IN_PROGRESS',
  "startLat" DOUBLE PRECISION,
  "startLon" DOUBLE PRECISION,
  "endLat" DOUBLE PRECISION,
  "endLon" DOUBLE PRECISION,
  "startOdometerKm" DOUBLE PRECISION,
  "endOdometerKm" DOUBLE PRECISION,
  "distanceKm" DOUBLE PRECISION,
  "durationSec" INTEGER,
  "isEstimated" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX "trips_vehicleId_startedAt_idx" ON "trips" ("vehicleId", "startedAt");
