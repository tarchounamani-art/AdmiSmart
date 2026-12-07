"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.mediaUploadTempDirectory = exports.MAX_MEDIA_UPLOAD_BYTES = void 0;
exports.getMediaMimeInfo = getMediaMimeInfo;
exports.createMediaStorageKey = createMediaStorageKey;
exports.getCandidateMediaFilePath = getCandidateMediaFilePath;
exports.storeCandidateMedia = storeCandidateMedia;
exports.removeCandidateMedia = removeCandidateMedia;
exports.removeStagedCandidateMedia = removeStagedCandidateMedia;
exports.getCandidateMediaTempPath = getCandidateMediaTempPath;
const crypto_1 = require("crypto");
const promises_1 = require("fs/promises");
const path_1 = __importDefault(require("path"));
const MediaType_1 = require("../enums/MediaType");
exports.MAX_MEDIA_UPLOAD_BYTES = 100 * 1024 * 1024;
const storageRoot = path_1.default.resolve(process.env.MEDIA_STORAGE_DIR || path_1.default.join(process.cwd(), "storage", "candidate-answer-media"));
exports.mediaUploadTempDirectory = path_1.default.join(storageRoot, ".tmp");
const acceptedMimeTypes = {
    "audio/webm": { mediaType: MediaType_1.MediaType.AUDIO, extension: ".webm" },
    "audio/ogg": { mediaType: MediaType_1.MediaType.AUDIO, extension: ".ogg" },
    "audio/mp4": { mediaType: MediaType_1.MediaType.AUDIO, extension: ".m4a" },
    "audio/mpeg": { mediaType: MediaType_1.MediaType.AUDIO, extension: ".mp3" },
    "audio/wav": { mediaType: MediaType_1.MediaType.AUDIO, extension: ".wav" },
    "audio/x-wav": { mediaType: MediaType_1.MediaType.AUDIO, extension: ".wav" },
    "video/webm": { mediaType: MediaType_1.MediaType.VIDEO, extension: ".webm" },
    "video/mp4": { mediaType: MediaType_1.MediaType.VIDEO, extension: ".mp4" },
    "video/ogg": { mediaType: MediaType_1.MediaType.VIDEO, extension: ".ogv" },
    "video/quicktime": { mediaType: MediaType_1.MediaType.VIDEO, extension: ".mov" },
    "video/x-matroska": { mediaType: MediaType_1.MediaType.VIDEO, extension: ".webm" },
    "video/x-msvideo": { mediaType: MediaType_1.MediaType.VIDEO, extension: ".mp4" },
};
function getMediaMimeInfo(mimeType) {
    const normalizedMimeType = mimeType.split(";")[0]?.trim().toLowerCase();
    if (!normalizedMimeType)
        return null;
    const accepted = acceptedMimeTypes[normalizedMimeType];
    return accepted ? { ...accepted, mimeType: normalizedMimeType } : null;
}
function createMediaStorageKey(extension) {
    return `${(0, crypto_1.randomUUID)()}${extension}`;
}
function getCandidateMediaFilePath(sessionId, storageKey) {
    if (!Number.isInteger(sessionId) || sessionId <= 0)
        return null;
    if (!/^[0-9a-f-]{36}\.(webm|ogg|m4a|mp3|wav|mp4|ogv|mov)$/i.test(storageKey)) {
        return null;
    }
    const sessionDirectory = path_1.default.resolve(storageRoot, String(sessionId));
    const mediaPath = path_1.default.resolve(sessionDirectory, storageKey);
    return mediaPath.startsWith(`${sessionDirectory}${path_1.default.sep}`) ? mediaPath : null;
}
async function storeCandidateMedia(stagedPath, sessionId, storageKey) {
    const destinationPath = getCandidateMediaFilePath(sessionId, storageKey);
    if (!destinationPath)
        throw new Error("Invalid generated media storage key");
    await (0, promises_1.mkdir)(path_1.default.dirname(destinationPath), { recursive: true });
    await (0, promises_1.rename)(stagedPath, destinationPath);
    return destinationPath;
}
async function removeCandidateMedia(sessionId, storageKey) {
    const mediaPath = getCandidateMediaFilePath(sessionId, storageKey);
    if (!mediaPath)
        return;
    await (0, promises_1.unlink)(mediaPath).catch((error) => {
        if (error.code !== "ENOENT")
            throw error;
    });
}
async function removeStagedCandidateMedia(stagedPath) {
    await (0, promises_1.unlink)(stagedPath).catch((error) => {
        if (error.code !== "ENOENT")
            throw error;
    });
}
function getCandidateMediaTempPath(filename) {
    if (!/^[0-9a-f-]{36}\.upload$/i.test(filename))
        return null;
    const tempPath = path_1.default.resolve(exports.mediaUploadTempDirectory, filename);
    return tempPath.startsWith(`${exports.mediaUploadTempDirectory}${path_1.default.sep}`) ? tempPath : null;
}
