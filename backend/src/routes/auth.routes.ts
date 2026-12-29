import { Router } from "express";
import rateLimit from "express-rate-limit";
import { env } from "../config/env";
import { validate } from "../middleware/validate";
import { loginSchema } from "../validation/auth.schema";
import { requireAuth } from "../middleware/auth";
import { getMe, postLogin } from "../controllers/auth.controller";

const router = Router();

const loginLimiter = rateLimit({
  windowMs: env.loginRateLimitWindowMs,
  max: env.loginRateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: { message: "Too many login attempts. Try again later." } },
});

router.post("/login", loginLimiter, validate({ body: loginSchema }), postLogin);
router.get("/me", requireAuth, getMe);

export default router;
