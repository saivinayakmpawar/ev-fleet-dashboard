import { z } from "zod";
import { VEHICLE_CATEGORY_VALUES, VehicleCategory } from "../types/enums";

export const createVehicleSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[A-Za-z0-9_-]+$/, "code may only contain letters, numbers, - and _"),
  name: z.string().trim().min(1).max(120),
  category: z.enum(VEHICLE_CATEGORY_VALUES).default(VehicleCategory.DELIVERY_VAN),
  isSimulated: z.boolean().default(true),
});

export const vehicleIdParamSchema = z.object({
  id: z.string().min(1),
});

export const historyQuerySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  limit: z.coerce.number().int().min(1).max(5000).default(500),
});

export type CreateVehicleInput = z.infer<typeof createVehicleSchema>;
