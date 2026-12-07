"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.candidateAnswerMediaUpload = candidateAnswerMediaUpload;
const fs_1 = require("fs");
const crypto_1 = require("crypto");
const multer_1 = __importDefault(require("multer"));
const HttpError_1 = require("../utils/HttpError");
const candidateAnswerMediaStorage_1 = require("../utils/candidateAnswerMediaStorage");
(0, fs_1.mkdirSync)(candidateAnswerMediaStorage_1.mediaUploadTempDirectory, { recursive: true });
const upload = (0, multer_1.default)({
    storage: multer_1.default.diskStorage({
        destination: (_req, _file, callback) => callback(null, candidateAnswerMediaStorage_1.mediaUploadTempDirectory),
        filename: (_req, _file, callback) => callback(null, `${(0, crypto_1.randomUUID)()}.upload`),
    }),
    limits: {
        fileSize: candidateAnswerMediaStorage_1.MAX_MEDIA_UPLOAD_BYTES,
        files: 1,
        fields: 4,
        fieldSize: 1024,
    },
    fileFilter: (_req, file, callback) => {
        if (file.mimetype === "application/octet-stream") {
            callback(null, true);
            return;
        }
        if (!(0, candidateAnswerMediaStorage_1.getMediaMimeInfo)(file.mimetype)) {
            callback(new HttpError_1.HttpError(415, "Unsupported media MIME type"));
            return;
        }
        callback(null, true);
    },
}).single("file");
function candidateAnswerMediaUpload(req, res, next) {
    upload(req, res, (error) => {
        if (!error) {
            next();
            return;
        }
        if (req.file?.filename) {
            const stagedPath = (0, candidateAnswerMediaStorage_1.getCandidateMediaTempPath)(req.file.filename);
            if (stagedPath)
                void (0, candidateAnswerMediaStorage_1.removeStagedCandidateMedia)(stagedPath).catch(() => undefined);
        }
        if (error instanceof multer_1.default.MulterError) {
            const tooLarge = error.code === "LIMIT_FILE_SIZE";
            res.status(tooLarge ? 413 : 400).json({
                error: tooLarge ? "Media file exceeds the 100 MiB upload limit" : "Invalid media upload",
            });
            return;
        }
        if (error instanceof HttpError_1.HttpError) {
            res.status(error.status).json({ error: error.message });
            return;
        }
        res.status(400).json({ error: "Unable to process media upload" });
    });
}
