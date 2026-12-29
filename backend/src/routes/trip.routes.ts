import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { tripQuerySchema } from "../validation/trip.schema";
import { exportTripsCsv, listTrips } from "../controllers/trip.controller";

const router = Router();

router.use(requireAuth);

router.get("/", validate({ query: tripQuerySchema }), listTrips);
router.get("/export", validate({ query: tripQuerySchema }), exportTripsCsv);

export default router;
