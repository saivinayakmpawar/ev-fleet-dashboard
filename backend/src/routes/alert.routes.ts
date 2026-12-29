import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { Role } from "../types/enums";
import { alertIdParamSchema, alertQuerySchema } from "../validation/alert.schema";
import { acknowledgeAlert, exportAlertsCsv, listAlerts, resolveAlert } from "../controllers/alert.controller";

const router = Router();

router.use(requireAuth);

router.get("/", validate({ query: alertQuerySchema }), listAlerts);
router.get("/export", validate({ query: alertQuerySchema }), exportAlertsCsv);
router.post("/:id/acknowledge", requireRole(Role.ADMIN), validate({ params: alertIdParamSchema }), acknowledgeAlert);
router.post("/:id/resolve", requireRole(Role.ADMIN), validate({ params: alertIdParamSchema }), resolveAlert);

export default router;
