export function successResponse<T>(data: T, meta?: { total: number; page: number; limit: number }) {
  return { data, error: null, ...(meta ? { meta } : {}) };
}

export function errorResponse(message: string, code: string, details?: unknown) {
  return { data: null, error: { message, code, ...(details ? { details } : {}) } };
}
