import type { Request, Response } from "express";
import { getCurrentUser } from "../middlewares/authMiddleware.ts";
import { getImageUrl, getUploadDetails, registerImage } from "../services/media.service.ts";

// POST /api/media/upload-url
export async function postUploadUrl(req: Request, res: Response): Promise<void> {
  const result = await getUploadDetails({
    contentType: req.body?.contentType,
    size: req.body?.size,
  });
  res.status(200).json({ status: "success", data: result });
}

// POST /api/media/images
export async function postImage(req: Request, res: Response): Promise<void> {
  const user = getCurrentUser(res);
  const media = await registerImage({
    key: req.body?.key,
    contentType: req.body?.contentType,
    size: req.body?.size,
    alt: req.body?.alt,
    ownerId: user.id,
  });
  res.status(201).json({ status: "success", data: media });
}

// GET /api/media/images/:id: redirects to a temporary B2 URL.
export async function getImage(req: Request<{ id: string }>, res: Response): Promise<void> {
  const url = await getImageUrl(req.params.id);
  res.setHeader("Cache-Control", "private, max-age=3000");
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  res.redirect(302, url);
}
