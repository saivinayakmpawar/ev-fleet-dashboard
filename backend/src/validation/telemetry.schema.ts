import { z } from "zod";

// One ingested telemetry reading. Mirrors the simulator's payload shape but is
// validated independently -- the API never trusts the sender.
export const telemetryIngestSchema = z.object({
  vehicleCode: z
    .string()
    .trim()
    .min(1, "vehicleCode is required")
    .max(64, "vehicleCode is too long")
    .regex(/^[A-Za-z0-9_-]+$/, "vehicleCode may only contain letters, numbers, - and _"),

  // Unix epoch seconds when the reading was taken on the vehicle.
  recordedAt: z
    .number({ error: "recordedAt must be a unix timestamp (seconds)" })
    .positive("recordedAt must be a positive unix timestamp"),

  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),

  socPercent: z
    .number({ error: "socPercent must be a number" })
    .min(0, "socPercent must be between 0 and 100")
    .max(100, "socPercent must be between 0 and 100"),

  batteryVoltage: z.number().min(0).max(2000).nullable().optional(),
  batteryTempC: z.number().min(-40).max(150).nullable().optional(),
  motorTempC: z.number().min(-40).max(250).nullable().optional(),

  speedKph: z.number().min(0, "speedKph cannot be negative").max(300, "speedKph is out of range"),
  odometerKm: z.number().min(0, "odometerKm cannot be negative"),

  chargingState: z.boolean(),
  faultCode: z.string().trim().max(64).nullable().optional(),
})
  // Latitude and longitude must either both be present or both be absent.
  .refine(
    (d) => (d.latitude == null) === (d.longitude == null),
    { message: "latitude and longitude must both be provided or both omitted" }
  );

export type TelemetryIngestInput = z.infer<typeof telemetryIngestSchema>;
