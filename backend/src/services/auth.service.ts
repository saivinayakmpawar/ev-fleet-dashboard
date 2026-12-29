import bcrypt from "bcryptjs";
import { pool } from "../db/pool";
import { ApiError } from "../utils/ApiError";
import { signToken } from "../middleware/auth";
import { Role } from "../types/enums";

interface UserRow {
  id: string;
  email: string;
  name: string;
  role: Role;
  passwordHash: string;
}

export async function login(email: string, password: string) {
  const { rows } = await pool.query<UserRow>(
    `SELECT "id", "email", "name", "role", "passwordHash" FROM "users" WHERE "email" = $1`,
    [email.toLowerCase()]
  );
  const user = rows[0];
  if (!user) {
    throw ApiError.unauthorized("Invalid email or password");
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw ApiError.unauthorized("Invalid email or password");
  }
  const token = signToken({ id: user.id, email: user.email, role: user.role, name: user.name });
  return {
    token,
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  };
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}
