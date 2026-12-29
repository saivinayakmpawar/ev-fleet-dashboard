export type Role = "ADMIN" | "VIEWER";
export type VehicleCategory = "DELIVERY_VAN" | "CARGO_TRUCK" | "UTILITY_VEHICLE" | "CARGO_VEHICLE";
export type CommunicationStatus = "online" | "stale" | "offline";
export type OperatingStatus = "MOVING" | "STOPPED" | "CHARGING" | "FAULTED" | "UNKNOWN";
export type AlertType =
  | "LOW_BATTERY"
  | "HIGH_BATTERY_TEMP"
  | "HIGH_MOTOR_TEMP"
  | "VEHICLE_OFFLINE"
  | "ABNORMAL_TELEMETRY"
  | "DIAGNOSTIC_FAULT";
export type AlertSeverity = "INFO" | "WARNING" | "CRITICAL";
export type AlertStatus = "ACTIVE" | "ACKNOWLEDGED" | "RESOLVED";
export type TripStatus = "IN_PROGRESS" | "COMPLETED" | "ESTIMATED";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface TelemetrySnapshot {
  recordedAt: string;
  receivedAt: string;
  latitude: number | null;
  longitude: number | null;
  locationAt: string | null;
  socPercent: number;
  batteryVoltage: number | null;
  batteryTempC: number | null;
  motorTempC: number | null;
  speedKph: number;
  odometerKm: number;
  chargingState: boolean;
  faultCode: string | null;
}

export interface FleetVehicle {
  id: string;
  code: string;
  name: string;
  category: VehicleCategory;
  isSimulated: boolean;
  communicationStatus: CommunicationStatus;
  operatingStatus: OperatingStatus;
  activeAlertCount: number;
  telemetry: TelemetrySnapshot | null;
}

export interface FleetSummary {
  total: number;
  online: number;
  offline: number;
  moving: number;
  criticalAlerts: number;
  avgSocPercent: number | null;
}

export interface FleetResponse {
  vehicles: FleetVehicle[];
  summary: FleetSummary;
}

export interface Vehicle {
  id: string;
  code: string;
  name: string;
  category: VehicleCategory;
  isSimulated: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TelemetryReading {
  id: string;
  vehicleId: string;
  recordedAt: string;
  receivedAt: string;
  latitude: number | null;
  longitude: number | null;
  socPercent: number;
  batteryVoltage: number | null;
  batteryTempC: number | null;
  motorTempC: number | null;
  speedKph: number;
  odometerKm: number;
  chargingState: boolean;
  faultCode: string | null;
}

export interface Alert {
  id: string;
  vehicleId: string;
  vehicleCode: string;
  vehicleName: string;
  type: AlertType;
  severity: AlertSeverity;
  description: string;
  status: AlertStatus;
  conditionKey: string;
  createdAt: string;
  acknowledgedAt: string | null;
  acknowledgedBy: string | null;
  resolvedAt: string | null;
  resolvedBy: string | null;
}

export interface Trip {
  id: string;
  vehicleId: string;
  vehicleCode: string;
  vehicleName: string;
  startedAt: string;
  endedAt: string | null;
  status: TripStatus;
  startLat: number | null;
  startLon: number | null;
  endLat: number | null;
  endLon: number | null;
  startOdometerKm: number | null;
  endOdometerKm: number | null;
  distanceKm: number | null;
  durationSec: number | null;
  isEstimated: boolean;
}

export interface PageMeta {
  page: number;
  pageSize: number;
  total: number;
}
