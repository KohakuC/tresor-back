import { Router } from "express";
import { getHealth } from "../controllers/health.controller.ts";

const healthRouter = Router();

// GET /health
healthRouter.get("/", getHealth);

export default healthRouter;
