import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AstValidationError } from '../services/astService.js';
import { logger } from '../utils/logger.js';

export class HttpError extends Error {
  readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
  }
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof HttpError) {
    res.status(err.statusCode).json({
      error: err.message,
      statusCode: err.statusCode,
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Validation failed',
      details: err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
    return;
  }

  if (err instanceof AstValidationError) {
    res.status(400).json({
      error: err.message,
      statusCode: 400,
    });
    return;
  }

  const message = err instanceof Error ? err.message : 'Internal server error';
  logger.error('Unhandled request error', {
    method: req.method,
    path: req.path,
    message,
  });

  res.status(500).json({
    error: 'Internal server error',
    statusCode: 500,
  });
}
