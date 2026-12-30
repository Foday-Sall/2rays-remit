import pino from "pino";

// Errors from Stripe and Postgres can hold names, card digits and secrets, so only the safe parts are logged.
export const safeError = (e: any) =>
  e && typeof e === "object"
    ? { type: e.name, message: e.message, code: e.code, status: e.statusCode ?? e.status, constraint: e.constraint, requestId: e.requestId, stack: e.stack }
    : { message: String(e) };

export const logger = pino({ serializers: { err: safeError } });
