import type { ZodType } from "zod";
import { BadRequest } from "../errors.ts";

export function parseBody<T>(schema: ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) throw new BadRequest(result.error.issues[0]?.message ?? "Check the details and try again.");
  return result.data;
}
