import { readFile, stat } from "fs/promises";
import { AppDataSource } from "../../data-source";
import { CandidateAnswer } from "../../entity/CandidateAnswer";
import { SessionQuestion } from "../../entity/SessionQuestion";
import { QuestionType } from "../../enums/QuestionType";
import { TestCategory } from "../../enums/TestCategory";
import { TranscriptionStatus } from "../../enums/TranscriptionStatus";
import { MediaType } from "../../enums/MediaType";
import { HttpError } from "../../utils/HttpError";
import {
  getCandidateMediaFilePath,
  getMediaMimeInfo,
  MAX_MEDIA_UPLOAD_BYTES,
} from "../../utils/candidateAnswerMediaStorage";
import { sessionLifecycleService } from "../SessionLifecycleService";
import { candidateAnswerMediaService } from "./CandidateAnswerMediaService";

type MediaAnalysisDetail = {
  score: number;
  feedback: string;
  evidence: string[];
};

export type MediaEvaluationResult = {
  evaluationStatus: "COMPLETED" | "PARTIAL" | "FAILED";
  score: number;
  feedback: string;
  transcription: string;
  contentAnalysis: MediaAnalysisDetail;
  criterionEvaluations: Array<{
    criterionId: number;
    score: number;
    feedback: string;
    evidence: string[];
  }>;
  pronunciationAnalysis: MediaAnalysisDetail;
  fluencyAnalysis: MediaAnalysisDetail;
  vocabularyAnalysis: MediaAnalysisDetail;
  clarityAnalysis: MediaAnalysisDetail;
  presentationAnalysis: MediaAnalysisDetail | null;
  strengths: string[];
  improvements: string[];
  evidence: string[];
};

function emptyAnalysis(feedback: string): MediaAnalysisDetail {
  return { score: 0, feedback, evidence: [] };
}

function failedResult(feedback: string, transcription = ""): MediaEvaluationResult {
  return {
    evaluationStatus: "FAILED",
    score: 0,
    feedback,
    transcription,
    contentAnalysis: emptyAnalysis(feedback),
    criterionEvaluations: [],
    pronunciationAnalysis: emptyAnalysis(feedback),
    fluencyAnalysis: emptyAnalysis(feedback),
    vocabularyAnalysis: emptyAnalysis(feedback),
    clarityAnalysis: emptyAnalysis(feedback),
    presentationAnalysis: null,
    strengths: [],
    improvements: [],
    evidence: [],
  };
}

function isAnalysisDetail(value: any): value is MediaAnalysisDetail {
  return Boolean(
    value
    && Number.isInteger(value.score)
    && value.score >= 0
    && value.score <= 100
    && typeof value.feedback === "string"
    && Array.isArray(value.evidence)
    && value.evidence.every((item: unknown) => typeof item === "string"),
  );
}

function isValidEvaluation(value: any, criterionIds: number[], mediaType: MediaType): value is MediaEvaluationResult {
  const expectedIds = new Set(criterionIds);
  const returnedIds = Array.isArray(value?.criterionEvaluations)
    ? value.criterionEvaluations.map((item: any) => item?.criterionId)
    : [];
  return Boolean(
    value
    && ["COMPLETED", "PARTIAL", "FAILED"].includes(value.evaluationStatus)
    && Number.isInteger(value.score)
    && value.score >= 0
    && value.score <= 100
    && typeof value.feedback === "string"
    && typeof value.transcription === "string"
    && isAnalysisDetail(value.contentAnalysis)
    && isAnalysisDetail(value.pronunciationAnalysis)
    && isAnalysisDetail(value.fluencyAnalysis)
    && isAnalysisDetail(value.vocabularyAnalysis)
    && isAnalysisDetail(value.clarityAnalysis)
    && (mediaType === MediaType.AUDIO ? value.presentationAnalysis === null : isAnalysisDetail(value.presentationAnalysis))
    && Array.isArray(value.criterionEvaluations)
    && returnedIds.length === expectedIds.size
    && new Set(returnedIds).size === returnedIds.length
    && returnedIds.every((id: unknown) => Number.isInteger(id) && expectedIds.has(id as number))
    && value.criterionEvaluations.every((item: any) =>
      Number.isInteger(item.score)
      && item.score >= 0
      && item.score <= 100
      && typeof item.feedback === "string"
      && Array.isArray(item.evidence)
      && item.evidence.every((entry: unknown) => typeof entry === "string"),
    )
    && Array.isArray(value.strengths)
    && value.strengths.every((item: unknown) => typeof item === "string")
    && Array.isArray(value.improvements)
    && value.improvements.every((item: unknown) => typeof item === "string")
    && Array.isArray(value.evidence)
    && value.evidence.every((item: unknown) => typeof item === "string"),
  );
}

export class MediaEvaluationService {
  async evaluate(sessionId: number, sessionQuestionId: number, userId: number): Promise<MediaEvaluationResult> {
    const session = await sessionLifecycleService.getOwnedSession(sessionId, userId);
    if (session.testCategory !== TestCategory.MAIN_TEST) {
      throw new HttpError(400, "Media evaluation is only available for MAIN_TEST sessions");
    }

    const sessionQuestion = await AppDataSource.getRepository(SessionQuestion).findOne({
      where: { id: sessionQuestionId, sessionId },
      relations: ["question"],
    });
    if (!sessionQuestion) throw new HttpError(404, "Question not found in this session");
    if (sessionQuestion.question.questionType !== QuestionType.MEDIA) {
      throw new HttpError(400, "This session question does not have a media response");
    }

    const answerRepository = AppDataSource.getRepository(CandidateAnswer);
    let answer = await answerRepository.findOne({
      where: { sessionQuestion: { id: sessionQuestion.id } },
      order: { id: "DESC" },
    });
    if (!answer?.mediaUrl || !answer.mediaType || !answer.mimeType) {
      return failedResult("No recorded response is available for evaluation.");
    }

    const storageKey = answer.mediaUrl;
    const mediaType = answer.mediaType;
    const mimeInfo = getMediaMimeInfo(answer.mimeType);
    const filePath = getCandidateMediaFilePath(sessionId, storageKey);
    if (!filePath || !mimeInfo || mimeInfo.mediaType !== mediaType) {
      return failedResult("The stored recording metadata is invalid.", answer.transcription ?? "");
    }

    let media: Buffer;
    try {
      const metadata = await stat(filePath);
      if (!metadata.isFile() || metadata.size <= 0) {
        return failedResult("The stored recording is unavailable or empty.", answer.transcription ?? "");
      }
      if (metadata.size > MAX_MEDIA_UPLOAD_BYTES) {
        return failedResult("The stored recording exceeds the supported size limit.", answer.transcription ?? "");
      }
      media = await readFile(filePath);
      if (media.byteLength <= 0) {
        return failedResult("The stored recording could not be read.", answer.transcription ?? "");
      }
    } catch (error) {
      console.error("MAIN_TEST media evaluation could not read stored recording", {
        sessionId,
        sessionQuestionId,
        error: error instanceof Error ? error.message : error,
      });
      return failedResult("The stored recording is unavailable or corrupted.", answer.transcription ?? "");
    }

    let transcription = answer.transcriptionStatus === TranscriptionStatus.COMPLETED
      ? answer.transcription?.trim() ?? ""
      : "";
    if (!transcription) {
      await candidateAnswerMediaService.retryTranscription(sessionId, sessionQuestionId, userId).catch((error: unknown) => {
        console.warn("Existing transcription service failed before detailed media evaluation", error);
      });
      answer = await answerRepository.findOne({
        where: { sessionQuestion: { id: sessionQuestion.id } },
        order: { id: "DESC" },
      }) ?? answer;
      if (answer.transcriptionStatus === TranscriptionStatus.COMPLETED) {
        transcription = answer.transcription?.trim() ?? "";
      }
    }

    const snapshot = session.programSnapshot;
    if (!snapshot) {
      return failedResult("The session has no frozen program snapshot.", transcription);
    }
    const mapping = session.mainTestEvaluation?.questionCriteriaMappings?.find(
      (item) => item.sessionQuestionId === sessionQuestion.id,
    );
    const criterionIds = mapping?.criterionIds ?? [];
    const snapshotCriteria = snapshot.programDimensions.flatMap((dimension) => dimension.criteria);
    const snapshotCriterionIds = new Set(snapshotCriteria.map((criterion) => criterion.criterionId));
    if (criterionIds.some((criterionId) => !snapshotCriterionIds.has(criterionId))) {
      return failedResult("The question mapping contains a criterion outside the session snapshot.", transcription);
    }

    const mappedIds = new Set(criterionIds);
    const dimensions = snapshot.programDimensions
      .map((dimension) => ({
        dimensionId: dimension.dimensionId,
        dimensionName: dimension.dimensionName,
        dimensionWeight: dimension.dimensionWeight,
        criteria: dimension.criteria
          .filter((criterion) => mappedIds.has(criterion.criterionId))
          .map((criterion) => ({
            criterionId: criterion.criterionId,
            criterionName: criterion.criterion.name,
            criterionDescription: criterion.criterion.description,
            criteriaWeight: criterion.criteriaWeight,
          })),
      }))
      .filter((dimension) => dimension.criteria.length > 0);

    const evaluationRequest = {
      questionStatement: sessionQuestion.question.text,
      questionType: "MEDIA",
      mediaType,
      transcription: transcription || null,
      expectation: sessionQuestion.question.expectation ?? null,
      language: session.language ?? null,
      mediaDuration: answer.mediaDuration,
      dimensions,
      criterionIds,
    };
    const aiServiceUrl = process.env.PYTHON_AI_SERVICE_URL || "http://localhost:8001/generate-questions";
    const evaluationUrl = process.env.PYTHON_AI_MEDIA_EVALUATION_URL
      || aiServiceUrl.replace(/\/generate-questions\/?$/, "/evaluate-media-answer");
    const formData = new FormData();
    formData.append("file", new Blob([new Uint8Array(media)], { type: mimeInfo.mimeType }), storageKey);
    formData.append("evaluationRequest", JSON.stringify(evaluationRequest));

    let response: Response;
    try {
      response = await fetch(evaluationUrl, {
        method: "POST",
        body: formData,
        signal: AbortSignal.timeout(360_000),
      });
    } catch (error) {
      console.error("MAIN_TEST media evaluation AI request failed", error);
      return failedResult("The AI media evaluation service is unavailable.", transcription);
    }
    if (!response.ok) {
      console.error("MAIN_TEST media evaluation AI service returned an error", {
        status: response.status,
        body: await response.text().catch(() => ""),
      });
      return failedResult("The AI media evaluation service could not evaluate this recording.", transcription);
    }

    let result: unknown;
    try {
      result = await response.json();
    } catch {
      return failedResult("The AI media evaluation service returned malformed JSON.", transcription);
    }
    if (!isValidEvaluation(result, criterionIds, mediaType)) {
      return failedResult("The AI media evaluation service returned an invalid evaluation.", transcription);
    }

    const evaluation = result as MediaEvaluationResult;
    if (!transcription && evaluation.transcription.trim()) {
      answer.transcription = evaluation.transcription;
      answer.transcriptionStatus = TranscriptionStatus.COMPLETED;
      await answerRepository.save(answer);
    }
    return evaluation;
  }
}

export const mediaEvaluationService = new MediaEvaluationService();
