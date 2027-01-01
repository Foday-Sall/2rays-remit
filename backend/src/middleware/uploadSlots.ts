import type { RequestHandler } from "express";

const AT_ONCE = 6; // photos are held in memory while they arrive, so a few big uploads more could stop the server
const LONGEST_MS = 3 * 60_000;

// One upload per person and a few in total. Runs after requireSignIn and before the body is read.
export function uploadSlots(): RequestHandler {
  const uploading = new Set<string>();
  return (req, res, next) => {
    if (res.closed) return; // the sender has gone, and "close" will not come again to free a slot
    const userId = res.locals.userId as string;
    if (uploading.has(userId)) return void res.status(429).json({ error: "Your photos are still being sent. Wait a moment." });
    if (uploading.size >= AT_ONCE) return void res.status(503).json({ error: "Many people are sending photos right now. Try again in a minute." });
    uploading.add(userId);
    const tooSlow = setTimeout(() => req.destroy(), LONGEST_MS);
    res.once("close", () => { clearTimeout(tooSlow); uploading.delete(userId); });
    next();
  };
}
