import { Router } from "express";

export const healthRoutes = () => Router().get("/health", (_req, res) => void res.json({ ok: true }));
