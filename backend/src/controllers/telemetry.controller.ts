import { Request, Response } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { ingestTelemetry } from "../services/telemetry.service";

export const postIngest = asyncHandler(async (req: Request, res: Response) => {
  const result = await ingestTelemetry(req.body);
  res.status(201).json({ ok: true, data: result });
});
