import { OperatingStatus } from "../types/enums";
import { env } from "../config/env";

export type CommunicationStatus = "online" | "stale" | "offline";

// Communication status is derived at read time from "now - last received",
// never stored, so it is always accurate regardless of polling interval.
export function communicationStatus(lastReceivedAt: Date | null | undefined, now: Date = new Date()): CommunicationStatus {
  if (!lastReceivedAt) return "offline";
  const ageSeconds = (now.getTime() - lastReceivedAt.getTime()) / 1000;
  if (ageSeconds > env.offlineAfterSeconds) return "offline";
  if (ageSeconds > env.staleAfterSeconds) return "stale";
  return "online";
}

// Operating status reflects what the vehicle is doing right now, independent
// of whether we can currently hear from it (a vehicle can be "online" and
// "stopped" at the same time).
export function deriveOperatingStatus(input: {
  speedKph: number;
  chargingState: boolean;
  faultCode?: string | null;
}): OperatingStatus {
  if (input.faultCode) return OperatingStatus.FAULTED;
  if (input.chargingState) return OperatingStatus.CHARGING;
  if (input.speedKph > 1) return OperatingStatus.MOVING;
  return OperatingStatus.STOPPED;
}
