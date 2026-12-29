import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { ApiError } from "../utils/ApiError";
import { logger } from "../utils/logger";

// Wrap an async route handler so rejected promises reach the error middleware.
export function asyncHandler<T extends (req: Request, res: Response, next: NextFunction) => Promise<unknown>>(
  fn: T
) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
}

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({ ok: false, error: { message: `No route for ${req.method} ${req.path}` } });
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    res.status(400).json({
      ok: false,
      error: { message: "Validation failed", issues: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })) },
    });
    return;
  }

  if (err instanceof ApiError) {
    if (err.status >= 500) {
      logger.error(err.message, { stack: err.stack });
    }
    res.status(err.status).json({ ok: false, error: { message: err.message, details: err.details } });
    return;
  }

  const error = err as Error;
  logger.error("Unhandled error", { message: error?.message, stack: error?.stack });
  res.status(500).json({ ok: false, error: { message: "Internal server error" } });
}
