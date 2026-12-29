import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { Role } from "../types/enums";
import { createUserSchema } from "../validation/user.schema";
import { createUser, listUsers } from "../controllers/user.controller";

const router = Router();

router.use(requireAuth, requireRole(Role.ADMIN));

router.get("/", listUsers);
router.post("/", validate({ body: createUserSchema }), createUser);

export default router;
