import { AppDataSource } from "../../data-source";
import { stat } from "fs/promises";
import { CandidateAnswer } from "../../entity/CandidateAnswer";
import { Session } from "../../entity/Session";
import { SessionQuestion } from "../../entity/SessionQuestion";
import { QuestionType } from "../../enums/QuestionType";
import { SessionStatus } from "../../enums/SessionStatus";
import { TestCategory } from "../../enums/TestCategory";
import { TranscriptionStatus } from "../../enums/TranscriptionStatus";
import { MediaType } from "../../enums/MediaType";
import { HttpError } from "../../utils/HttpError";
import {
  createMediaStorageKey,
  getCandidateMediaFilePath,
  getMediaMimeInfo,
  MAX_MEDIA_UPLOAD_BYTES,
  removeCandidateMedia,
  removeStagedCandidateMedia,
  storeCandidateMedia,
} from "../../utils/candidateAnswerMediaStorage";
import { sessionLifecycleService } from "../SessionLifecycleService";

type UploadedMediaFile = Express.Multer.File;

type UploadMetadata = {
  mediaDuration?: unknown;
  mediaType?: unknown;
};

type RecordingProcessResult = {
  transcriptionStatus: TranscriptionStatus;
  failureReason?: string;
};

function safeTranscriptionFailureReason(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  const unavailableModel = message.match(/Gemini model ([\w.-]+) unavailable:\s*(\d{3})/i);
  if (unavailableModel) {
    return `Gemini model ${unavailableModel[1]} is unavailable (HTTP ${unavailableModel[2]}). Check the model settings and restart the AI service.`;
  }

  const requestFailure = message.match(/Gemini request failed:\s*(\d{3})/i);
  if (requestFailure) {
    return `Gemini request failed (HTTP ${requestFailure[1]}). Check the AI service logs.`;
  }

  return "AI recording analysis failed. Check the AI service logs for details.";
}

function parseMediaDuration(value: unknown): number {
  if (value === undefined || value === null || value === "") {
    throw new HttpError(400, "Media duration is required in seconds");
  }
  if (typeof value !== "string" && typeof value !== "number") {
    throw new HttpError(400, "Media duration must be a number of seconds");
  }

  const duration = Number(value);
  if (!Number.isFinite(duration) || duration <= 0 || duration > 3600) {
    throw new HttpError(400, "Media duration must be greater than 0 and no more than 3600 seconds");
  }
  return duration;
}

export class CandidateAnswerMediaService {
  async getForCandidate(sessionId: number, sessionQuestionId: number, userId: number, role = "CANDIDAT") {
    if (!Number.isInteger(sessionId) || sessionId <= 0) {
      throw new HttpError(400, "Invalid session id");
    }
    if (!Number.isInteger(sessionQuestionId) || sessionQuestionId <= 0) {
      throw new HttpError(400, "Invalid session question id");
    }

    let session: Session;
    if (role === "CANDIDAT") {
      session = await sessionLifecycleService.getOwnedSession(sessionId, userId);
    } else if (role === "JURY" || role === "ADMIN") {
      const foundSession = await AppDataSource.getRepository(Session).findOne({ where: { id: sessionId } });
      if (!foundSession) throw new HttpError(404, "Session not found");
      session = foundSession;
      if (session.status !== SessionStatus.COMPLETED) throw new HttpError(409, "Session is not completed");
    } else {
      throw new HttpError(403, "Access denied");
    }
    if (session.testCategory !== TestCategory.MAIN_TEST) {
      throw new HttpError(400, "Media playback is only available for MAIN_TEST sessions");
    }

    const sessionQuestion = await AppDataSource.getRepository(SessionQuestion).findOne({
      where: { id: sessionQuestionId, sessionId },
      relations: ["question"],
    });
    if (!sessionQuestion) throw new HttpError(404, "Question not found in this session");
    if (
      sessionQuestion.question.questionCategory !== TestCategory.MAIN_TEST
      || sessionQuestion.question.questionType !== QuestionType.MEDIA
    ) {
      throw new HttpError(400, "This session question does not have a media response");
    }

    const answers = await AppDataSource.getRepository(CandidateAnswer).find({
      where: { sessionQuestion: { id: sessionQuestion.id } },
      order: { id: "DESC" },
      take: 1,
    });
    const answer = answers[0];
    if (!answer?.mediaUrl || !answer.mediaType || !answer.mimeType) {
      throw new HttpError(404, "No recording exists for this question");
    }

    const mimeInfo = getMediaMimeInfo(answer.mimeType);
    if (!mimeInfo || mimeInfo.mediaType !== answer.mediaType) {
      throw new HttpError(404, "Recording metadata is invalid");
    }

    const filePath = getCandidateMediaFilePath(sessionId, answer.mediaUrl);
    if (!filePath) throw new HttpError(404, "Recording not found");

    let fileSize: number;
    try {
      fileSize = (await stat(filePath)).size;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        throw new HttpError(404, "Recording not found");
      }
      throw error;
    }

    return {
      filePath,
      mimeType: mimeInfo.mimeType,
      mediaType: answer.mediaType,
      fileSize,
    };
  }

  async upload(
    sessionId: number,
    sessionQuestionId: number,
    userId: number,
    file: UploadedMediaFile | undefined,
    metadata: UploadMetadata,
  ) {
    if (!Number.isInteger(sessionId) || sessionId <= 0) {
      throw new HttpError(400, "Invalid session id");
    }
    if (!Number.isInteger(sessionQuestionId) || sessionQuestionId <= 0) {
      throw new HttpError(400, "Invalid session question id");
    }
    if (!file) throw new HttpError(400, "A media file is required in the 'file' field");

    let mimeInfo = getMediaMimeInfo(file.mimetype);
    if (!mimeInfo && file.mimetype === "application/octet-stream") {
      if (metadata.mediaType === MediaType.AUDIO) {
        mimeInfo = { mediaType: MediaType.AUDIO, extension: ".webm", mimeType: "audio/webm" };
      } else if (metadata.mediaType === MediaType.VIDEO) {
        mimeInfo = { mediaType: MediaType.VIDEO, extension: ".webm", mimeType: "video/webm" };
      }
    }
    if (!mimeInfo) throw new HttpError(415, "Unsupported media MIME type");
    if (file.size <= 0 || file.size > MAX_MEDIA_UPLOAD_BYTES) {
      throw new HttpError(413, "Media file must be between 1 byte and 100 MiB");
    }

    if (metadata.mediaType !== undefined && metadata.mediaType !== mimeInfo.mediaType) {
      throw new HttpError(400, "mediaType does not match the uploaded file MIME type");
    }

    const mediaDuration = parseMediaDuration(metadata.mediaDuration);
    const storageKey = createMediaStorageKey(mimeInfo.extension);
    let newlyStoredPath: string | null = null;

    try {
      const result = await AppDataSource.transaction(async (manager) => {
        const session = await sessionLifecycleService.getOwnedSession(sessionId, userId, manager);
        if (session.testCategory !== TestCategory.MAIN_TEST) {
          throw new HttpError(400, "Media uploads are only available for MAIN_TEST sessions");
        }
        if (session.status === SessionStatus.EXPIRED) {
          throw new HttpError(410, "Session has expired");
        }
        if (session.status !== SessionStatus.IN_PROGRESS || session.completed) {
          throw new HttpError(409, `Session is ${session.status.toLowerCase()}`);
        }

        if (
          mediaDuration !== null
          && session.startedAt
          && session.expiresAt
          && mediaDuration > (session.expiresAt.getTime() - session.startedAt.getTime()) / 1000
        ) {
          throw new HttpError(400, "Media duration exceeds the session duration");
        }

        const sessionQuestion = await manager.getRepository(SessionQuestion).findOne({
          where: { id: sessionQuestionId, sessionId },
          relations: ["question"],
        });
        if (!sessionQuestion) {
          throw new HttpError(404, "Question not found in this session");
        }
        if (
          sessionQuestion.question.questionCategory !== TestCategory.MAIN_TEST
          || sessionQuestion.question.questionType !== QuestionType.MEDIA
        ) {
          throw new HttpError(400, "This session question does not accept a media response");
        }
        const requiredMediaType = session.configMain?.mediaType ?? sessionQuestion.question.recordingMode;
        if (requiredMediaType && requiredMediaType !== mimeInfo.mediaType) {
          throw new HttpError(400, "Recording media type does not match the question requirements");
        }
        const minDuration = session.configMain?.minDurationSeconds ?? sessionQuestion.question.minDurationSeconds ?? 0;
        const maxDuration = session.configMain?.maxDurationSeconds ?? sessionQuestion.question.maxDurationSeconds ?? 3600;
        if (mediaDuration < minDuration || mediaDuration > maxDuration) {
          throw new HttpError(400, `Recording duration must be between ${minDuration} and ${maxDuration} seconds`);
        }

        const answerRepository = manager.getRepository(CandidateAnswer);
        const existingAnswers = await answerRepository.find({
          where: { sessionQuestion: { id: sessionQuestion.id } },
          order: { id: "DESC" },
          take: 1,
        });
        const answer = existingAnswers[0] ?? answerRepository.create({
          sessionQuestion,
          selectedOptionIds: [],
        });
        const previousMediaUrl = answer.mediaUrl;

        newlyStoredPath = await storeCandidateMedia(file.path, sessionId, storageKey);
        answer.mediaUrl = storageKey;
        answer.mediaType = mimeInfo.mediaType;
        answer.mimeType = mimeInfo.mimeType;
        answer.mediaDuration = mediaDuration;
        answer.transcription = null;
        answer.transcriptionStatus = TranscriptionStatus.PENDING;
        answer.aiEvaluation = null;
        await answerRepository.save(answer);

        return {
          answerId: answer.id,
          sessionId,
          sessionQuestionId: sessionQuestion.id,
          mediaUrl: storageKey,
          mediaType: mimeInfo.mediaType,
          mimeType: mimeInfo.mimeType,
          mediaDuration,
          transcriptionStatus: TranscriptionStatus.PENDING,
          previousMediaUrl,
          questionText: sessionQuestion.question.text,
          expectation: sessionQuestion.question.expectation ?? "",
          language: session.language ?? "EN",
        };
      });

      if (result.previousMediaUrl && result.previousMediaUrl !== result.mediaUrl) {
        await removeCandidateMedia(sessionId, result.previousMediaUrl).catch((error: unknown) => {
          console.warn("Could not remove replaced candidate media file", error);
        });
      }

      const processingResult = await this.processRecording(
        result.sessionId,
        result.sessionQuestionId,
        result.mediaUrl,
        result.mimeType,
        result.questionText,
        result.expectation,
        result.language,
      );

      return {
        answerId: result.answerId,
        sessionId: result.sessionId,
        sessionQuestionId: result.sessionQuestionId,
        mediaUrl: result.mediaUrl,
        mediaType: result.mediaType,
        mimeType: result.mimeType,
        mediaDuration: result.mediaDuration,
        ...processingResult,
      };
    } catch (error) {
      if (newlyStoredPath) {
        await removeStagedCandidateMedia(newlyStoredPath).catch(() => undefined);
      }
      throw error;
    } finally {
      await removeStagedCandidateMedia(file.path).catch(() => undefined);
    }
  }

  async retryTranscription(sessionId: number, sessionQuestionId: number, userId: number) {
    if (!Number.isInteger(sessionId) || sessionId <= 0) throw new HttpError(400, "Invalid session id");
    if (!Number.isInteger(sessionQuestionId) || sessionQuestionId <= 0) throw new HttpError(400, "Invalid session question id");

    const session = await sessionLifecycleService.getOwnedSession(sessionId, userId);
    if (session.testCategory !== TestCategory.MAIN_TEST) {
      throw new HttpError(400, "Transcription retry is only available for MAIN_TEST sessions");
    }

    const sessionQuestion = await AppDataSource.getRepository(SessionQuestion).findOne({
      where: { id: sessionQuestionId, sessionId },
      relations: ["question"],
    });
    if (!sessionQuestion) throw new HttpError(404, "Question not found in this session");
    if (
      sessionQuestion.question.questionCategory !== TestCategory.MAIN_TEST
      || sessionQuestion.question.questionType !== QuestionType.MEDIA
    ) {
      throw new HttpError(400, "This session question does not have a media response");
    }

    const answer = await AppDataSource.getRepository(CandidateAnswer).findOne({
      where: { sessionQuestion: { id: sessionQuestionId }, },
      order: { id: "DESC" },
    });
    if (!answer?.mediaUrl || !answer.mimeType) {
      console.error("[transcription-retry] No recording found", {
        sessionId,
        sessionQuestionId,
        hasMediaUrl: Boolean(answer?.mediaUrl),
        mimeType: answer?.mimeType ?? null,
      });
      throw new HttpError(404, "No recording exists for this question");
    }

    console.info("[transcription-retry] Starting recording processing", {
      sessionId,
      sessionQuestionId,
      storageKey: answer.mediaUrl,
      mimeType: answer.mimeType,
      mediaDuration: answer.mediaDuration,
      language: session.language ?? "EN",
    });

    const processingResult = await this.processRecording(
      sessionId,
      sessionQuestionId,
      answer.mediaUrl,
      answer.mimeType,
      sessionQuestion.question.text,
      sessionQuestion.question.expectation ?? "",
      session.language ?? "EN",
    );

    return {
      sessionId,
      sessionQuestionId,
      ...processingResult,
    };
  }

  private async processRecording(
    sessionId: number,
    sessionQuestionId: number,
    storageKey: string,
    mimeType: string,
    question: string,
    expectation: string,
    language: string,
  ): Promise<RecordingProcessResult> {
    const repository = AppDataSource.getRepository(CandidateAnswer);
    const findCurrentAnswer = () => repository.findOne({
      where: { sessionQuestion: { id: sessionQuestionId }, mediaUrl: storageKey },
    });

    try {
      const answer = await findCurrentAnswer();
      if (!answer) {
        console.error("[transcription-retry] Answer no longer found before processing", {
          sessionId,
          sessionQuestionId,
          storageKey,
        });
        return {
          transcriptionStatus: TranscriptionStatus.FAILED,
          failureReason: "Recording could not be located for processing.",
        };
      }
      console.info("[transcription-retry] Marking answer PROCESSING", {
        sessionId,
        sessionQuestionId,
      });
      answer.transcriptionStatus = TranscriptionStatus.PROCESSING;
      await repository.save(answer);

      const filePath = getCandidateMediaFilePath(sessionId, storageKey);
      if (!filePath) throw new Error("Stored recording path is invalid");
      const file = await import("fs/promises").then(({ readFile }) => readFile(filePath));
      console.info("[transcription-retry] Recording loaded", {
        sessionId,
        sessionQuestionId,
        filePath,
        byteLength: file.byteLength,
      });

      const defaultUrl = "http://localhost:8001/generate-questions";
      const serviceUrl = process.env.PYTHON_AI_SERVICE_URL || defaultUrl;
      const processingUrl = process.env.PYTHON_AI_PROCESS_URL
        || serviceUrl.replace(/\/generate-questions\/?$/, "/process-recording");
      let response: Response | null = null;
      let processingError: unknown = null;
      console.info("[transcription-retry] Calling Python processing service", {
        sessionId,
        sessionQuestionId,
        processingUrl,
      });
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          const formData = new FormData();
          formData.append("file", new Blob([new Uint8Array(file)], { type: mimeType }), storageKey);
          formData.append("question", question);
          formData.append("expectation", expectation);
          formData.append("language", language);
          formData.append("mediaDuration", String(answer.mediaDuration ?? 0));
          response = await fetch(processingUrl, {
            method: "POST",
            body: formData,
            signal: AbortSignal.timeout(360_000),
          });
          console.info("[transcription-retry] Python response received", {
            sessionId,
            sessionQuestionId,
            attempt: attempt + 1,
            httpStatus: response.status,
            ok: response.ok,
          });
          if (response.ok) break;
          const responseBody = await response.text();
          console.error("[transcription-retry] Python processing returned an error", {
            sessionId,
            sessionQuestionId,
            attempt: attempt + 1,
            httpStatus: response.status,
            responseBody,
          });
          processingError = new Error(`AI recording processing failed: ${responseBody}`);
        } catch (error) {
          processingError = error;
        }
        if (attempt < 2) {
          await new Promise((resolve) => setTimeout(resolve, (attempt + 1) * 2000));
        }
      }
      if (!response?.ok) {
        throw processingError instanceof Error
          ? processingError
          : new Error("AI recording processing failed");
      }

      const result = await response.json() as {
        transcription?: unknown;
        score?: unknown;
        feedback?: unknown;
        transcriptionPrecision?: unknown;
      };
      if (
        typeof result.transcription !== "string"
        || typeof result.score !== "number"
        || typeof result.feedback !== "string"
        || typeof result.transcriptionPrecision !== "number"
      ) {
        throw new Error("AI service returned invalid recording analysis");
      }

      const latestAnswer = await findCurrentAnswer();
      if (!latestAnswer) {
        return {
          transcriptionStatus: TranscriptionStatus.FAILED,
          failureReason: "Recording answer was unavailable after processing.",
        };
      }
      latestAnswer.transcription = result.transcription;
      latestAnswer.transcriptionPrecision = Math.round(result.transcriptionPrecision * 10) / 10;
      latestAnswer.aiEvaluation = { score: result.score, feedback: result.feedback };
      latestAnswer.transcriptionStatus = TranscriptionStatus.COMPLETED;
      await repository.save(latestAnswer);
      console.info("[transcription-retry] Recording transcription completed", {
        sessionId,
        sessionQuestionId,
        transcriptionLength: result.transcription.length,
      });
      return { transcriptionStatus: TranscriptionStatus.COMPLETED };
    } catch (error: unknown) {
      console.error("[transcription-retry] Processing failed", {
        sessionId,
        sessionQuestionId,
        storageKey,
        error: error instanceof Error ? { name: error.name, message: error.message, stack: error.stack } : error,
      });
      const answer = await findCurrentAnswer().catch(() => null);
      if (answer) {
        answer.transcriptionStatus = TranscriptionStatus.FAILED;
        await repository.save(answer).catch((saveError: unknown) => {
          console.error("[transcription-retry] Could not persist FAILED status", {
            sessionId,
            sessionQuestionId,
            saveError,
          });
        });
        console.error("[transcription-retry] Persisted FAILED status", {
          sessionId,
          sessionQuestionId,
        });
      }
      return {
        transcriptionStatus: TranscriptionStatus.FAILED,
        failureReason: safeTranscriptionFailureReason(error),
      };
    }
  }
}

export const candidateAnswerMediaService = new CandidateAnswerMediaService();