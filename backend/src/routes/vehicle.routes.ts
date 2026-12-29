import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { Role } from "../types/enums";
import { createVehicleSchema, historyQuerySchema, vehicleIdParamSchema } from "../validation/vehicle.schema";
import {
  createVehicle,
  exportTelemetryCsv,
  getFleet,
  getVehicleDetail,
  getVehicleHistory,
  listVehicles,
} from "../controllers/vehicle.controller";

const router = Router();

router.use(requireAuth);

router.get("/fleet", getFleet);
router.get("/vehicles", listVehicles);
router.post("/vehicles", requireRole(Role.ADMIN), validate({ body: createVehicleSchema }), createVehicle);
router.get("/vehicles/:id", validate({ params: vehicleIdParamSchema }), getVehicleDetail);
router.get(
  "/vehicles/:id/history",
  validate({ params: vehicleIdParamSchema, query: historyQuerySchema }),
  getVehicleHistory
);
router.get(
  "/vehicles/:id/history/export",
  validate({ params: vehicleIdParamSchema, query: historyQuerySchema }),
  exportTelemetryCsv
);

export default router;
