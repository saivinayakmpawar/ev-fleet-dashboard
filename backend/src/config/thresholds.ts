// Configurable alert thresholds. These are reasonable development defaults for
// a demonstration fleet -- NOT manufacturer-approved safety limits. Override
// any of them with environment variables for a real deployment.

function num(name: string, fallback: number): number {
  const v = process.env[name];
  if (v == null || v === "") return fallback;
  const parsed = Number(v);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const thresholds = {
  lowBatterySocPercent: num("ALERT_LOW_SOC_PERCENT", 20),
  highBatteryTempC: num("ALERT_HIGH_BATTERY_TEMP_C", 60),
  highMotorTempC: num("ALERT_HIGH_MOTOR_TEMP_C", 110),
  // A single telemetry jump larger than this many km in one reading is treated
  // as abnormal (likely a GPS glitch or bad payload) rather than a real trip.
  maxPlausibleJumpKm: num("ALERT_MAX_JUMP_KM", 5),
};
