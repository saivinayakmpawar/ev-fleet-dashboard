import { Router } from "express";
import { validate } from "../middleware/validate";
import { telemetryIngestSchema } from "../validation/telemetry.schema";
import { postIngest } from "../controllers/telemetry.controller";

const router = Router();

// The simulator posts here directly.
// When INGEST_API_KEY is set, senders must present it in the x-api-key header.
router.post(
  "/ingest",
  (req, res, next) => {
    const key = process.env.INGEST_API_KEY;
    if (key && req.headers["x-api-key"] !== key) {
      return res.status(401).json({ ok: false, error: { message: "Invalid API key" } });
    }
    next();
  },
  validate({ body: telemetryIngestSchema }),
  postIngest
);

export default router;
