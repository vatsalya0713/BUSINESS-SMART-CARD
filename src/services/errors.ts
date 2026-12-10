/**
 * Standardized typed error codes and result envelopes across all service contracts.
 * Never leak raw stack traces, SQL errors, or secrets in user-facing messages.
 */
export type ServiceErrorCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "NOT_IMPLEMENTED"
  | "VALIDATION_ERROR"
  | "CONFLICT"
  | "SLUG_ALREADY_EXISTS"
  | "QUOTA_EXCEEDED"
  | "RATE_LIMITED"
  | "STORAGE_ERROR"
  | "INTERNAL_ERROR";

export interface ServiceResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
  errorCode?: ServiceErrorCode;
  details?: Record<string, string>;
}

export interface PaginatedResult<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
  total?: number;
}

export class AppServiceError extends Error {
  readonly code: ServiceErrorCode;
  readonly details?: Record<string, string>;

  constructor(code: ServiceErrorCode, message: string, details?: Record<string, string>) {
    super(message);
    this.name = "AppServiceError";
    this.code = code;
    this.details = details;
  }
}

export function okResult<T>(data: T): ServiceResult<T> {
  return { ok: true, data };
}

export function errResult<T = never>(
  errorCode: ServiceErrorCode,
  error: string,
  details?: Record<string, string>,
): ServiceResult<T> {
  return { ok: false, errorCode, error, details };
}
