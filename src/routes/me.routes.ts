import { Router } from "express";
import { getMe } from "../controllers/me.controller.ts";

const meRouter = Router();

// GET /api/me
meRouter.get("/", getMe);

export default meRouter;
