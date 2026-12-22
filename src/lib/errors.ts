import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

// Consistent API error shape (spec §7):
//   { "error": { "code": "VALIDATION_ERROR", "message": "...", "requestId": "..." } }
// Never leak stack traces or provider response bodies.

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'RATE_LIMITED'
  | 'UPSTREAM_ERROR'
  | 'INTERNAL_ERROR';

const STATUS: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 400,
  NOT_FOUND: 404,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  RATE_LIMITED: 429,
  UPSTREAM_ERROR: 502,
  INTERNAL_ERROR: 500,
};

export function newRequestId(): string {
  return globalThis.crypto.randomUUID();
}

export function errorResponse(
  code: ErrorCode,
  message: string,
  requestId: string = newRequestId(),
  status: number = STATUS[code],
) {
  return NextResponse.json({ error: { code, message, requestId } }, { status });
}

/** Map a thrown value to a safe error response without leaking internals. */
export function handleRouteError(e: unknown, requestId: string = newRequestId()) {
  if (e instanceof ZodError) {
    const message = e.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; ');
    return errorResponse('VALIDATION_ERROR', message, requestId);
  }
  const message = e instanceof Error ? e.message : 'Unexpected error.';
  // Validation-style messages from our own code map to 400; everything else is 500.
  return errorResponse('VALIDATION_ERROR', message, requestId);
}
