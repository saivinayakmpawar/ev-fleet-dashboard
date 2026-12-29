/**
 * One simulated electric three-wheeler: drives a loop of waypoints around a fixed center point,
 * occasionally detours to a "charger" location when its charge gets low,
 * and occasionally raises a random fault code. This produces clearly
 * synthetic but behaviorally realistic telemetry (SIMULATED DATA -- not a
 * real vehicle) for exercising the dashboard end to end.
 *
 * Adapted from the original project's simulator/fleet_sim.py driving loop.
 */

const CHARGER = { lat: 12.9784, lon: 77.6408 };
const FAULTS = ["BMS_CELL_IMBALANCE", "MOTOR_OVERTEMP", "CAN_TIMEOUT"];
const CAP_KWH = 10.0;
const KWH_PER_KM = 0.08;
// One simulator tick represents this many seconds of real driving, so
// vehicle movement is visible without waiting for real elapsed time.
export const SIM_SECONDS_PER_TICK = 40;

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

export interface TelemetryPayload {
  vehicleCode: string;
  recordedAt: number;
  latitude: number;
  longitude: number;
  socPercent: number;
  batteryVoltage: number;
  speedKph: number;
  batteryTempC: number;
  motorTempC: number;
  odometerKm: number;
  chargingState: boolean;
  faultCode: string | null;
}

export class SimulatedVehicle {
  readonly code: string;
  private waypoints: { lat: number; lon: number }[];
  private lat: number;
  private lon: number;
  private target = 1;
  private soc: number;
  private speedKph = 0;
  private batteryTempC = 28;
  private motorTempC = 25;
  private odometerKm: number;
  private charging = false;
  private toCharger = false;
  private fault: string | null = null;
  private faultTicksRemaining = 0;

  constructor(index: number) {
    this.code = `EV-${String(index + 1).padStart(2, "0")}`;
    const cy = 12.97 + rand(-0.04, 0.04);
    const cx = 77.59 + rand(-0.05, 0.05);
    const r = rand(0.015, 0.035);
    const angles = Array.from({ length: 5 }, () => rand(0, 2 * Math.PI)).sort((a, b) => a - b);
    this.waypoints = angles.map((a) => ({ lat: cy + r * Math.sin(a), lon: cx + r * Math.cos(a) }));
    this.lat = this.waypoints[0].lat;
    this.lon = this.waypoints[0].lon;
    this.soc = rand(35, 95);
    this.odometerKm = rand(500, 9000);
  }

  private haversineStepKm(toLat: number, toLon: number): number {
    const dy = toLat - this.lat;
    const dx = (toLon - this.lon) * 0.975; // crude longitude correction at this latitude
    return Math.hypot(dy, dx) * 111;
  }

  tick() {
    if (this.charging) {
      this.speedKph = 0;
      this.soc = Math.min(100, this.soc + 2.5);
      if (this.soc >= 90) {
        this.charging = false;
        this.toCharger = false;
      }
    } else {
      const target = this.toCharger ? CHARGER : this.waypoints[this.target];
      let dist = this.haversineStepKm(target.lat, target.lon);
      this.speedKph = Math.max(5, rand(24, 32));
      let step = (this.speedKph * SIM_SECONDS_PER_TICK) / 3600;

      if (dist <= step) {
        this.lat = target.lat;
        this.lon = target.lon;
        step = dist;
        if (this.toCharger) {
          this.charging = true;
        } else {
          this.target = (this.target + 1) % this.waypoints.length;
        }
      } else {
        const dy = target.lat - this.lat;
        const dx = target.lon - this.lon;
        this.lat += (dy * step) / dist;
        this.lon += (dx * step) / dist;
      }

      this.odometerKm += step;
      this.soc = Math.max(0, this.soc - (step * KWH_PER_KM * 100) / CAP_KWH);
      if (this.soc < 20 && !this.toCharger) {
        this.toCharger = true;
      }
    }

    // Fault injection: a small per-tick chance of raising a fault, which
    // then clears itself after a number of ticks.
    if (this.faultTicksRemaining > 0) {
      this.faultTicksRemaining -= 1;
      if (this.faultTicksRemaining === 0) this.fault = null;
    } else if (Math.random() < 0.004) {
      this.fault = FAULTS[Math.floor(Math.random() * FAULTS.length)];
      this.faultTicksRemaining = 20;
    }

    const targetMotorTemp = 28 + this.speedKph * 0.7 + (this.fault === "MOTOR_OVERTEMP" ? 95 : 0);
    this.motorTempC += (targetMotorTemp - this.motorTempC) * 0.2;
    const targetBatteryTemp = 25 + this.speedKph * 0.35 + (this.charging ? 8 : 0);
    this.batteryTempC += (targetBatteryTemp - this.batteryTempC) * 0.12;
  }

  payload(): TelemetryPayload {
    return {
      vehicleCode: this.code,
      recordedAt: Date.now() / 1000,
      latitude: Number(this.lat.toFixed(6)),
      longitude: Number(this.lon.toFixed(6)),
      socPercent: Number(this.soc.toFixed(1)),
      batteryVoltage: Number((46 + (this.soc / 100) * 8).toFixed(1)),
      speedKph: Number(this.speedKph.toFixed(1)),
      batteryTempC: Number(this.batteryTempC.toFixed(1)),
      motorTempC: Number(this.motorTempC.toFixed(1)),
      odometerKm: Number(this.odometerKm.toFixed(1)),
      chargingState: this.charging,
      faultCode: this.fault,
    };
  }
}
