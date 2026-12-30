import { logger } from "./logger.ts";

// Work that goes on after the answer is sent. Workers cut it off without waitUntil.
export type Background = (work: Promise<unknown>) => void;

export const logFailure = (e: unknown) => logger.error({ err: e }, "Background work failed");
export const runAfter: Background = (work) => void work.catch(logFailure);
