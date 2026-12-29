// Mirrors the enum types in prisma/schema.prisma (kept as data-model
// documentation). The database types are created by the SQL migration.

export const Role = { ADMIN: "ADMIN", VIEWER: "VIEWER" } as const;
export type Role = (typeof Role)[keyof typeof Role];
export const ROLE_VALUES = Object.values(Role) as [Role, ...Role[]];

export const VehicleCategory = {
  DELIVERY_VAN: "DELIVERY_VAN",
  CARGO_TRUCK: "CARGO_TRUCK",
  UTILITY_VEHICLE: "UTILITY_VEHICLE",
  CARGO_VEHICLE: "CARGO_VEHICLE",
} as const;
export type VehicleCategory = (typeof VehicleCategory)[keyof typeof VehicleCategory];
export const VEHICLE_CATEGORY_VALUES = Object.values(VehicleCategory) as [VehicleCategory, ...VehicleCategory[]];

export const OperatingStatus = {
  MOVING: "MOVING",
  STOPPED: "STOPPED",
  CHARGING: "CHARGING",
  FAULTED: "FAULTED",
  UNKNOWN: "UNKNOWN",
} as const;
export type OperatingStatus = (typeof OperatingStatus)[keyof typeof OperatingStatus];

export const AlertType = {
  LOW_BATTERY: "LOW_BATTERY",
  HIGH_BATTERY_TEMP: "HIGH_BATTERY_TEMP",
  HIGH_MOTOR_TEMP: "HIGH_MOTOR_TEMP",
  VEHICLE_OFFLINE: "VEHICLE_OFFLINE",
  ABNORMAL_TELEMETRY: "ABNORMAL_TELEMETRY",
  DIAGNOSTIC_FAULT: "DIAGNOSTIC_FAULT",
} as const;
export type AlertType = (typeof AlertType)[keyof typeof AlertType];

export const AlertSeverity = { INFO: "INFO", WARNING: "WARNING", CRITICAL: "CRITICAL" } as const;
export type AlertSeverity = (typeof AlertSeverity)[keyof typeof AlertSeverity];
export const ALERT_SEVERITY_VALUES = Object.values(AlertSeverity) as [AlertSeverity, ...AlertSeverity[]];

export const AlertStatus = { ACTIVE: "ACTIVE", ACKNOWLEDGED: "ACKNOWLEDGED", RESOLVED: "RESOLVED" } as const;
export type AlertStatus = (typeof AlertStatus)[keyof typeof AlertStatus];
export const ALERT_STATUS_VALUES = Object.values(AlertStatus) as [AlertStatus, ...AlertStatus[]];

export const TripStatus = { IN_PROGRESS: "IN_PROGRESS", COMPLETED: "COMPLETED", ESTIMATED: "ESTIMATED" } as const;
export type TripStatus = (typeof TripStatus)[keyof typeof TripStatus];
