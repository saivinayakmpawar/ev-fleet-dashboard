import { z } from "zod";
import { ALERT_SEVERITY_VALUES, ALERT_STATUS_VALUES } from "../types/enums";

export const alertQuerySchema = z.object({
  vehicleId: z.string().optional(),
  severity: z.enum(ALERT_SEVERITY_VALUES).optional(),
  status: z.enum(ALERT_STATUS_VALUES).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(50),
});

export const alertIdParamSchema = z.object({
  id: z.string().min(1),
});
