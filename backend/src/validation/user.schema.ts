import { z } from "zod";
import { ROLE_VALUES, Role } from "../types/enums";

export const createUserSchema = z.object({
  email: z.email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  name: z.string().trim().min(1).max(120),
  role: z.enum(ROLE_VALUES).default(Role.VIEWER),
});
