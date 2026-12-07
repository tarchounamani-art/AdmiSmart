import { randomUUID } from "crypto";
import { mkdir, rename, unlink } from "fs/promises";
import path from "path";
import { MediaType } from "../enums/MediaType";

export const MAX_MEDIA_UPLOAD_BYTES = 100 * 1024 * 1024;

const storageRoot = path.resolve(
  process.env.MEDIA_STORAGE_DIR || path.join(process.cwd(), "storage", "candidate-answer-media"),
);

export const mediaUploadTempDirectory = path.join(storageRoot, ".tmp");

const acceptedMimeTypes: Record<string, { mediaType: MediaType; extension: string }> = {
  "audio/webm": { mediaType: MediaType.AUDIO, extension: ".webm" },
  "audio/ogg": { mediaType: MediaType.AUDIO, extension: ".ogg" },
  "audio/mp4": { mediaType: MediaType.AUDIO, extension: ".m4a" },
  "audio/mpeg": { mediaType: MediaType.AUDIO, extension: ".mp3" },
  "audio/wav": { mediaType: MediaType.AUDIO, extension: ".wav" },
  "audio/x-wav": { mediaType: MediaType.AUDIO, extension: ".wav" },
  "video/webm": { mediaType: MediaType.VIDEO, extension: ".webm" },
  "video/mp4": { mediaType: MediaType.VIDEO, extension: ".mp4" },
  "video/ogg": { mediaType: MediaType.VIDEO, extension: ".ogv" },
  "video/quicktime": { mediaType: MediaType.VIDEO, extension: ".mov" },
  "video/x-matroska": { mediaType: MediaType.VIDEO, extension: ".webm" },
  "video/x-msvideo": { mediaType: MediaType.VIDEO, extension: ".mp4" },
};

export function getMediaMimeInfo(mimeType: string) {
  const normalizedMimeType = mimeType.split(";")[0]?.trim().toLowerCase();
  if (!normalizedMimeType) return null;

  const accepted = acceptedMimeTypes[normalizedMimeType];
  return accepted ? { ...accepted, mimeType: normalizedMimeType } : null;
}

export function createMediaStorageKey(extension: string) {
  return `${randomUUID()}${extension}`;
}

export function getCandidateMediaFilePath(sessionId: number, storageKey: string) {
  if (!Number.isInteger(sessionId) || sessionId <= 0) return null;
  if (!/^[0-9a-f-]{36}\.(webm|ogg|m4a|mp3|wav|mp4|ogv|mov)$/i.test(storageKey)) {
    return null;
  }

  const sessionDirectory = path.resolve(storageRoot, String(sessionId));
  const mediaPath = path.resolve(sessionDirectory, storageKey);
  return mediaPath.startsWith(`${sessionDirectory}${path.sep}`) ? mediaPath : null;
}

export async function storeCandidateMedia(
  stagedPath: string,
  sessionId: number,
  storageKey: string,
) {
  const destinationPath = getCandidateMediaFilePath(sessionId, storageKey);
  if (!destinationPath) throw new Error("Invalid generated media storage key");

  await mkdir(path.dirname(destinationPath), { recursive: true });
  await rename(stagedPath, destinationPath);
  return destinationPath;
}

export async function removeCandidateMedia(sessionId: number, storageKey: string) {
  const mediaPath = getCandidateMediaFilePath(sessionId, storageKey);
  if (!mediaPath) return;
  await unlink(mediaPath).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
  });
}

export async function removeStagedCandidateMedia(stagedPath: string) {
  await unlink(stagedPath).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
  });
}

export function getCandidateMediaTempPath(filename: string) {
  if (!/^[0-9a-f-]{36}\.upload$/i.test(filename)) return null;
  const tempPath = path.resolve(mediaUploadTempDirectory, filename);
  return tempPath.startsWith(`${mediaUploadTempDirectory}${path.sep}`) ? tempPath : null;
}