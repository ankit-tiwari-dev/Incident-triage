import type { Request, Response, NextFunction, ErrorRequestHandler } from 'express';
import { AppError } from '../errors/appError.js';

export const errorHandler: ErrorRequestHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      code: err.code,
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  if (
    typeof err === 'object' &&
    err !== null &&
    (('code' in err && (err as unknown as { code: number }).code === 11000) ||
      ('message' in err && typeof (err as unknown as { message: string }).message === 'string' && (err as unknown as { message: string }).message.includes('E11000')))
  ) {
    res.status(409).json({
      code: 'DUPLICATE_INCIDENT',
      message: 'An unresolved incident already exists for this service with the same title.',
    });
    return;
  }

  console.error('Unhandled Error:', err);
  res.status(500).json({
    code: 'INTERNAL_SERVER_ERROR',
    message: 'An unexpected internal server error occurred.',
  });
};
