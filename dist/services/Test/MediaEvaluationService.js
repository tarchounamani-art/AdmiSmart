"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mediaEvaluationService = exports.MediaEvaluationService = void 0;
const promises_1 = require("fs/promises");
const data_source_1 = require("../../data-source");
const CandidateAnswer_1 = require("../../entity/CandidateAnswer");
const SessionQuestion_1 = require("../../entity/SessionQuestion");
const QuestionType_1 = require("../../enums/QuestionType");
const TestCategory_1 = require("../../enums/TestCategory");
const TranscriptionStatus_1 = require("../../enums/TranscriptionStatus");
const MediaType_1 = require("../../enums/MediaType");
const HttpError_1 = require("../../utils/HttpError");
const candidateAnswerMediaStorage_1 = require("../../utils/candidateAnswerMediaStorage");
const SessionLifecycleService_1 = require("../SessionLifecycleService");
const CandidateAnswerMediaService_1 = require("./CandidateAnswerMediaService");
function emptyAnalysis(feedback) {
    return { score: 0, feedback, evidence: [] };
}
function failedResult(feedback, transcription = "") {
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
function isAnalysisDetail(value) {
    return Boolean(value
        && Number.isInteger(value.score)
        && value.score >= 0
        && value.score <= 100
        && typeof value.feedback === "string"
        && Array.isArray(value.evidence)
        && value.evidence.every((item) => typeof item === "string"));
}
function isValidEvaluation(value, criterionIds, mediaType) {
    const expectedIds = new Set(criterionIds);
    const returnedIds = Array.isArray(value?.criterionEvaluations)
        ? value.criterionEvaluations.map((item) => item?.criterionId)
        : [];
    return Boolean(value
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
        && (mediaType === MediaType_1.MediaType.AUDIO ? value.presentationAnalysis === null : isAnalysisDetail(value.presentationAnalysis))
        && Array.isArray(value.criterionEvaluations)
        && returnedIds.length === expectedIds.size
        && new Set(returnedIds).size === returnedIds.length
        && returnedIds.every((id) => Number.isInteger(id) && expectedIds.has(id))
        && value.criterionEvaluations.every((item) => Number.isInteger(item.score)
            && item.score >= 0
            && item.score <= 100
            && typeof item.feedback === "string"
            && Array.isArray(item.evidence)
            && item.evidence.every((entry) => typeof entry === "string"))
        && Array.isArray(value.strengths)
        && value.strengths.every((item) => typeof item === "string")
        && Array.isArray(value.improvements)
        && value.improvements.every((item) => typeof item === "string")
        && Array.isArray(value.evidence)
        && value.evidence.every((item) => typeof item === "string"));
}
class MediaEvaluationService {
    async evaluate(sessionId, sessionQuestionId, userId) {
        const session = await SessionLifecycleService_1.sessionLifecycleService.getOwnedSession(sessionId, userId);
        if (session.testCategory !== TestCategory_1.TestCategory.MAIN_TEST) {
            throw new HttpError_1.HttpError(400, "Media evaluation is only available for MAIN_TEST sessions");
        }
        const sessionQuestion = await data_source_1.AppDataSource.getRepository(SessionQuestion_1.SessionQuestion).findOne({
            where: { id: sessionQuestionId, sessionId },
            relations: ["question"],
        });
        if (!sessionQuestion)
            throw new HttpError_1.HttpError(404, "Question not found in this session");
        if (sessionQuestion.question.questionType !== QuestionType_1.QuestionType.MEDIA) {
            throw new HttpError_1.HttpError(400, "This session question does not have a media response");
        }
        const answerRepository = data_source_1.AppDataSource.getRepository(CandidateAnswer_1.CandidateAnswer);
        let answer = await answerRepository.findOne({
            where: { sessionQuestion: { id: sessionQuestion.id } },
            order: { id: "DESC" },
        });
        if (!answer?.mediaUrl || !answer.mediaType || !answer.mimeType) {
            return failedResult("No recorded response is available for evaluation.");
        }
        const storageKey = answer.mediaUrl;
        const mediaType = answer.mediaType;
        const mimeInfo = (0, candidateAnswerMediaStorage_1.getMediaMimeInfo)(answer.mimeType);
        const filePath = (0, candidateAnswerMediaStorage_1.getCandidateMediaFilePath)(sessionId, storageKey);
        if (!filePath || !mimeInfo || mimeInfo.mediaType !== mediaType) {
            return failedResult("The stored recording metadata is invalid.", answer.transcription ?? "");
        }
        let media;
        try {
            const metadata = await (0, promises_1.stat)(filePath);
            if (!metadata.isFile() || metadata.size <= 0) {
                return failedResult("The stored recording is unavailable or empty.", answer.transcription ?? "");
            }
            if (metadata.size > candidateAnswerMediaStorage_1.MAX_MEDIA_UPLOAD_BYTES) {
                return failedResult("The stored recording exceeds the supported size limit.", answer.transcription ?? "");
            }
            media = await (0, promises_1.readFile)(filePath);
            if (media.byteLength <= 0) {
                return failedResult("The stored recording could not be read.", answer.transcription ?? "");
            }
        }
        catch (error) {
            console.error("MAIN_TEST media evaluation could not read stored recording", {
                sessionId,
                sessionQuestionId,
                error: error instanceof Error ? error.message : error,
            });
            return failedResult("The stored recording is unavailable or corrupted.", answer.transcription ?? "");
        }
        let transcription = answer.transcriptionStatus === TranscriptionStatus_1.TranscriptionStatus.COMPLETED
            ? answer.transcription?.trim() ?? ""
            : "";
        if (!transcription) {
            await CandidateAnswerMediaService_1.candidateAnswerMediaService.retryTranscription(sessionId, sessionQuestionId, userId).catch((error) => {
                console.warn("Existing transcription service failed before detailed media evaluation", error);
            });
            answer = await answerRepository.findOne({
                where: { sessionQuestion: { id: sessionQuestion.id } },
                order: { id: "DESC" },
            }) ?? answer;
            if (answer.transcriptionStatus === TranscriptionStatus_1.TranscriptionStatus.COMPLETED) {
                transcription = answer.transcription?.trim() ?? "";
            }
        }
        const snapshot = session.programSnapshot;
        if (!snapshot) {
            return failedResult("The session has no frozen program snapshot.", transcription);
        }
        const mapping = session.mainTestEvaluation?.questionCriteriaMappings?.find((item) => item.sessionQuestionId === sessionQuestion.id);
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
        let response;
        try {
            response = await fetch(evaluationUrl, {
                method: "POST",
                body: formData,
                signal: AbortSignal.timeout(360000),
            });
        }
        catch (error) {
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
        let result;
        try {
            result = await response.json();
        }
        catch {
            return failedResult("The AI media evaluation service returned malformed JSON.", transcription);
        }
        if (!isValidEvaluation(result, criterionIds, mediaType)) {
            return failedResult("The AI media evaluation service returned an invalid evaluation.", transcription);
        }
        const evaluation = result;
        if (!transcription && evaluation.transcription.trim()) {
            answer.transcription = evaluation.transcription;
            answer.transcriptionStatus = TranscriptionStatus_1.TranscriptionStatus.COMPLETED;
            await answerRepository.save(answer);
        }
        return evaluation;
    }
}
exports.MediaEvaluationService = MediaEvaluationService;
exports.mediaEvaluationService = new MediaEvaluationService();
