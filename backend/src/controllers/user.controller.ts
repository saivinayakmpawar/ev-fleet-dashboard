import { Request, Response } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { pool } from "../db/pool";
import { ApiError } from "../utils/ApiError";
import { hashPassword } from "../services/auth.service";

export const listUsers = asyncHandler(async (_req: Request, res: Response) => {
  const { rows } = await pool.query(
    `SELECT "id", "email", "name", "role", "createdAt" FROM "users" ORDER BY "createdAt" ASC`
  );
  res.json({ ok: true, data: rows });
});

export const createUser = asyncHandler(async (req: Request, res: Response) => {
  const email = req.body.email.toLowerCase();
  const { rows: existing } = await pool.query(`SELECT "id" FROM "users" WHERE "email" = $1`, [email]);
  if (existing[0]) throw ApiError.conflict("A user with this email already exists");

  const passwordHash = await hashPassword(req.body.password);
  const { rows } = await pool.query(
    `INSERT INTO "users" ("email", "name", "role", "passwordHash")
     VALUES ($1, $2, $3, $4)
     RETURNING "id", "email", "name", "role", "createdAt"`,
    [email, req.body.name, req.body.role, passwordHash]
  );
  res.status(201).json({ ok: true, data: rows[0] });
});
