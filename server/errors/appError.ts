export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'DUPLICATE_INCIDENT'
  | 'INVALID_STATUS_TRANSITION'
  | 'OUTDATED_VERSION'
  | 'INCIDENT_NOT_FOUND'
  | 'INTERNAL_SERVER_ERROR';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCode;
  public readonly details?: unknown;

  constructor(statusCode: number, code: ErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
