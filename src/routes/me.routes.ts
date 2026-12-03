import { Router } from "express";
import { getMe } from "../controllers/me.controller.ts";
import { authMiddleware } from "../middlewares/authMiddleware.ts";

const meRouter = Router();

// GET /api/me: 401 without a valid session.
meRouter.get("/", authMiddleware, getMe);

export default meRouter;
