import { logger } from "./logger.ts";

// Work that carries on after the answer is sent. On Workers this must go through waitUntil, or it is cut off.
export type Background = (work: Promise<unknown>) => void;

export const logFailure = (e: unknown) => logger.error({ err: e }, "Background work failed");
export const runAfter: Background = (work) => void work.catch(logFailure);
