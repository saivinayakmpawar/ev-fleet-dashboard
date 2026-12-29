import { NextFunction, Request, Response } from "express";
import { ZodType } from "zod";

interface Schemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

// Validates and replaces req.body/query/params with the parsed (and coerced) data.
// Throws ZodError on failure, which errorHandler turns into a 400.
export function validate(schemas: Schemas) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (schemas.body) req.body = schemas.body.parse(req.body);
    if (schemas.query) req.query = schemas.query.parse(req.query) as unknown as Request["query"];
    if (schemas.params) req.params = schemas.params.parse(req.params) as unknown as Request["params"];
    next();
  };
}
