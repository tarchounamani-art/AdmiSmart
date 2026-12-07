import { mkdirSync } from "fs";
import { randomUUID } from "crypto";
import multer from "multer";
import { Request, Response, NextFunction } from "express";
import { HttpError } from "../utils/HttpError";
import {
  getMediaMimeInfo,
  getCandidateMediaTempPath,
  MAX_MEDIA_UPLOAD_BYTES,
  mediaUploadTempDirectory,
  removeStagedCandidateMedia,
} from "../utils/candidateAnswerMediaStorage";

mkdirSync(mediaUploadTempDirectory, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, mediaUploadTempDirectory),
    filename: (_req, _file, callback) => callback(null, `${randomUUID()}.upload`),
  }),
  limits: {
    fileSize: MAX_MEDIA_UPLOAD_BYTES,
    files: 1,
    fields: 4,
    fieldSize: 1024,
  },
  fileFilter: (_req, file, callback) => {
    if (file.mimetype === "application/octet-stream") {
      callback(null, true);
      return;
    }
    if (!getMediaMimeInfo(file.mimetype)) {
      callback(new HttpError(415, "Unsupported media MIME type"));
      return;
    }
    callback(null, true);
  },
}).single("file");

export function candidateAnswerMediaUpload(req: Request, res: Response, next: NextFunction) {
  upload(req, res, (error: unknown) => {
    if (!error) {
      next();
      return;
    }

    if (req.file?.filename) {
      const stagedPath = getCandidateMediaTempPath(req.file.filename);
      if (stagedPath) void removeStagedCandidateMedia(stagedPath).catch(() => undefined);
    }

    if (error instanceof multer.MulterError) {
      const tooLarge = error.code === "LIMIT_FILE_SIZE";
      res.status(tooLarge ? 413 : 400).json({
        error: tooLarge ? "Media file exceeds the 100 MiB upload limit" : "Invalid media upload",
      });
      return;
    }

    if (error instanceof HttpError) {
      res.status(error.status).json({ error: error.message });
      return;
    }

    res.status(400).json({ error: "Unable to process media upload" });
  });
}
