import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import jwt from 'jsonwebtoken';
import { errorResponse } from '../utils/response.js';

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction) {
  console.error(`[${new Date().toISOString()}] Error:`, err.message);

  if (err instanceof ZodError) {
    res.status(400).json(
      errorResponse('Validation failed', 'VALIDATION_ERROR', err.flatten())
    );
    return;
  }

  if (err instanceof jwt.TokenExpiredError) {
    res.status(401).json(
      errorResponse('Token expired', 'TOKEN_EXPIRED')
    );
    return;
  }

  if (err instanceof jwt.JsonWebTokenError) {
    res.status(401).json(
      errorResponse('Invalid token', 'INVALID_TOKEN')
    );
    return;
  }

  const status = (err as { status?: number }).status || 500;
  const message = status === 500 ? 'Internal server error' : err.message;

  res.status(status).json(
    errorResponse(message, 'SERVER_ERROR')
  );
}
