import { Router } from "express";
import healthRouter from "./health.routes.ts";
import meRouter from "./me.routes.ts";

const router = Router();

// Une ligne par ressource : préfixe d'URL → routeur.
router.use("/health", healthRouter);
router.use("/api/me", meRouter);

export default router;
