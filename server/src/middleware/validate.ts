import { z } from 'zod';
import { Request, Response, NextFunction } from 'express';
import { errorResponse } from '../utils/response.js';

export function validate(schema: z.ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json(
        errorResponse('Validation failed', 'VALIDATION_ERROR', result.error.flatten())
      );
      return;
    }
    req.body = result.data;
    next();
  };
}

export function validateQuery(schema: z.ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      res.status(400).json(
        errorResponse('Invalid query parameters', 'VALIDATION_ERROR', result.error.flatten())
      );
      return;
    }
    req.query = result.data;
    next();
  };
}
