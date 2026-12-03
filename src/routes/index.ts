import { Router } from "express";
import healthRouter from "./health.routes.ts";
import meRouter from "./me.routes.ts";
import mediaRouter from "./media.routes.ts";

const router = Router();

// One line per resource: URL prefix → router.
router.use("/health", healthRouter);
router.use("/api/health", healthRouter);
router.use("/api/me", meRouter);
router.use("/api/media", mediaRouter);

export default router;
