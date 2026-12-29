import type { CommunicationStatus } from "../api/types";

// Mirrors the backend's default communication-status thresholds
// (OFFLINE_AFTER_SECONDS / STALE_AFTER_SECONDS) for display purposes on
// pages that don't already receive a computed status from /api/fleet. The
// authoritative determination always happens server-side.
const OFFLINE_AFTER_SECONDS = 30;
const STALE_AFTER_SECONDS = 10;

export function communicationStatusFor(receivedAtIso: string | null | undefined): CommunicationStatus {
  if (!receivedAtIso) return "offline";
  const ageSeconds = (Date.now() - new Date(receivedAtIso).getTime()) / 1000;
  if (ageSeconds > OFFLINE_AFTER_SECONDS) return "offline";
  if (ageSeconds > STALE_AFTER_SECONDS) return "stale";
  return "online";
}
