import { Request, Response } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import * as authService from "../services/auth.service";

export const postLogin = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;
  const result = await authService.login(email, password);
  res.json({ ok: true, data: result });
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  res.json({ ok: true, data: req.user });
});
