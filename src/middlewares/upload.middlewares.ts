import multer from "multer";
import type { NextFunction, Request, Response } from "express";

export const EXTENSOES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => cb(null, file.mimetype in EXTENSOES),
}).single("imagem");

export function uploadImagem(req: Request, res: Response, next: NextFunction) {
  upload(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      const msg =
        error.code === "LIMIT_FILE_SIZE"
          ? "A imagem deve ter no máximo 2 MB."
          : "Erro ao enviar a imagem.";
      return res.status(400).json({ error: msg });
    }
    if (error) return next(error);
    next();
  });
}