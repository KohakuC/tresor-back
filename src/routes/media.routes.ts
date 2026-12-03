import { Router } from "express";
import { getImage, postImage, postUploadUrl } from "../controllers/media.controller.ts";
import { authMiddleware } from "../middlewares/authMiddleware.ts";

const mediaRouter = Router();

// POST /api/media/upload-url
mediaRouter.post("/upload-url", authMiddleware, postUploadUrl);
// POST /api/media/images
mediaRouter.post("/images", authMiddleware, postImage);
// GET /api/media/images/:id
mediaRouter.get("/images/:id", getImage);

export default mediaRouter;
