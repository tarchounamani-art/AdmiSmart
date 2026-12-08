"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mainTestEvaluationService = exports.MainTestEvaluationService = void 0;
exports.validateJuryRequest = validateJuryRequest;
const data_source_1 = require("../../data-source");
const Session_1 = require("../../entity/Session");
const SessionQuestion_1 = require("../../entity/SessionQuestion");
const MainTestEvaluationStatus_1 = require("../../enums/MainTestEvaluationStatus");
const QuestionType_1 = require("../../enums/QuestionType");
const SessionStatus_1 = require("../../enums/SessionStatus");
const TestCategory_1 = require("../../enums/TestCategory");
const HttpError_1 = require("../../utils/HttpError");
const MainTestScoringService_1 = require("./MainTestScoringService");
const MediaEvaluationService_1 = require("./MediaEvaluationService");
const QcmEvaluationService_1 = require("./QcmEvaluationService");
const TextEvaluationService_1 = require("./TextEvaluationService");
const WritingEvaluationService_1 = require("./WritingEvaluationService");
function validateSessionId(sessionId) {
    if (!Number.isInteger(sessionId) || sessionId <= 0)
        throw new HttpError_1.HttpError(400, "Invalid session id");
}
function toApiResponse(session, evaluation, sessionQuestions) {
    const questionDetails = new Map(sessionQuestions.map((sessionQuestion) => {
        const answer = [...(sessionQuestion.SessionAnswers ?? [])].sort((left, right) => right.id - left.id)[0];
        const selectedOptionIds = new Set(answer?.selectedOptionIds ?? []);
        const candidateAnswer = sessionQuestion.question.questionType === QuestionType_1.QuestionType.QCM
            ? (sessionQuestion.question.options ?? [])
                .filter((option) => selectedOptionIds.has(option.id))
                .map((option) => option.text)
                .join(" · ") || null
            : sessionQuestion.question.questionType === QuestionType_1.QuestionType.MEDIA
                ? null
                : answer?.textAnswer ?? null;
        const referenceAnswer = sessionQuestion.question.questionType === QuestionType_1.QuestionType.QCM
            ? (sessionQuestion.question.options ?? [])
                .filter((option) => option.isCorrect)
                .map((option) => option.text)
                .join(" · ") || null
            : sessionQuestion.question.questionType === QuestionType_1.QuestionType.QROC
                || sessionQuestion.question.questionType === QuestionType_1.QuestionType.WRITING
                ? sessionQuestion.question.expectation ?? null
                : null;
        return [sessionQuestion.id, {
                questionOrder: sessionQuestion.order,
                questionStatement: sessionQuestion.question.text,
                candidateAnswer,
                referenceAnswer,
                transcription: answer?.transcription ?? null,
                mediaType: answer?.mediaType ?? null,
                mediaDuration: answer?.mediaDuration ?? null,
            }];
    }));
    return {
        sessionId: session.id,
        evaluationStatus: evaluation.evaluationStatus,
        evaluatedAt: evaluation.evaluatedAt ?? null,
        globalScore: evaluation.globalScore,
        questionResults: (evaluation.questionResults ?? []).map((result) => ({
            ...result,
            questionOrder: questionDetails.get(result.sessionQuestionId)?.questionOrder ?? null,
            questionStatement: questionDetails.get(result.sessionQuestionId)?.questionStatement ?? null,
            candidateAnswer: questionDetails.get(result.sessionQuestionId)?.candidateAnswer ?? null,
            referenceAnswer: questionDetails.get(result.sessionQuestionId)?.referenceAnswer ?? null,
            transcription: questionDetails.get(result.sessionQuestionId)?.transcription ?? null,
            mediaType: questionDetails.get(result.sessionQuestionId)?.mediaType ?? null,
            mediaDuration: questionDetails.get(result.sessionQuestionId)?.mediaDuration ?? null,
        })),
        criterionScores: evaluation.criterionScores ?? [],
        dimensionScores: evaluation.dimensionScores ?? [],
        strengths: evaluation.strengths ?? [],
        improvements: evaluation.improvements ?? [],
        juryStatus: evaluation.juryStatus ?? "PENDING",
        juryScore: evaluation.juryScore ?? null,
        juryComment: evaluation.juryComment ?? null,
    };
}
function validateJuryRequest(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        throw new HttpError_1.HttpError(400, "A jury action body is required");
    }
    const body = value;
    if (Object.keys(body).some((key) => !["action", "score", "comment"].includes(key))) {
        throw new HttpError_1.HttpError(400, "The jury action body contains unsupported fields");
    }
    if (body.action !== "VALIDATE" && body.action !== "EVALUATE") {
        throw new HttpError_1.HttpError(400, "Jury action must be VALIDATE or EVALUATE");
    }
    if (body.action === "EVALUATE" && (typeof body.score !== "number" || !Number.isFinite(body.score) || body.score < 0 || body.score > 100)) {
        throw new HttpError_1.HttpError(400, "Jury score must be a number between 0 and 100");
    }
    if (body.action === "VALIDATE" && body.score !== undefined) {
        throw new HttpError_1.HttpError(400, "A score is only accepted for the EVALUATE action");
    }
    if (body.comment !== undefined && (typeof body.comment !== "string" || body.comment.length > 2000)) {
        throw new HttpError_1.HttpError(400, "Jury comment must be a string of at most 2000 characters");
    }
    return {
        action: body.action,
        ...(body.score === undefined ? {} : { score: body.score }),
        ...(body.comment === undefined ? {} : { comment: body.comment.trim() }),
    };
}
function safeErrorMessage(error) {
    if (error instanceof HttpError_1.HttpError && [422, 502, 503].includes(error.status))
        return error.message;
    return "The question could not be evaluated. Please retry.";
}
function failedQuestionResult(sessionQuestion, answer, message) {
    return {
        sessionQuestionId: sessionQuestion.id,
        candidateAnswerId: answer?.id ?? null,
        questionType: sessionQuestion.question.questionType,
        score: null,
        feedback: message,
        evidence: [],
        criterionEvaluations: [],
        strengths: [],
        improvements: [],
        evaluationStatus: MainTestEvaluationStatus_1.MainTestEvaluationStatus.FAILED,
    };
}
function retainPartialResult(previous, failureMessage) {
    return {
        ...previous,
        feedback: `${previous.feedback ?? ""}${previous.feedback ? "\n" : ""}${failureMessage}`,
    };
}
function toMediaQuestionResult(sessionQuestion, answer, result, session) {
    const criteria = new Map((session.programSnapshot?.programDimensions ?? []).flatMap((dimension) => dimension.criteria)
        .map((criterion) => [criterion.criterionId, criterion]));
    const failed = result.evaluationStatus === "FAILED";
    return {
        sessionQuestionId: sessionQuestion.id,
        candidateAnswerId: answer?.id ?? null,
        questionType: QuestionType_1.QuestionType.MEDIA,
        score: failed ? null : result.score,
        feedback: result.feedback,
        evidence: result.evidence,
        criterionEvaluations: failed ? [] : result.criterionEvaluations.map((evaluation) => {
            const criterion = criteria.get(evaluation.criterionId);
            return {
                criterionId: evaluation.criterionId,
                criterionName: criterion?.criterion.name ?? `Criterion ${evaluation.criterionId}`,
                score: evaluation.score,
                weight: criterion?.criteriaWeight ?? 0,
                status: "ASSESSED",
                feedback: evaluation.feedback,
                evidence: evaluation.evidence,
            };
        }),
        strengths: result.strengths,
        improvements: result.improvements,
        evaluationStatus: failed
            ? MainTestEvaluationStatus_1.MainTestEvaluationStatus.FAILED
            : result.evaluationStatus === "PARTIAL"
                ? MainTestEvaluationStatus_1.MainTestEvaluationStatus.PARTIAL
                : MainTestEvaluationStatus_1.MainTestEvaluationStatus.COMPLETED,
    };
}
class MainTestEvaluationService {
    constructor(dependencies) {
        this.claimSession = async (sessionId, candidateUserId) => {
            return data_source_1.AppDataSource.transaction(async (manager) => {
                const repository = manager.getRepository(Session_1.Session);
                const session = await repository.findOne({
                    where: { id: sessionId },
                    lock: { mode: "pessimistic_write" },
                });
                if (!session)
                    throw new HttpError_1.HttpError(404, "Session not found");
                const ownedSession = await repository.findOne({
                    where: { id: sessionId, candidat: { userId: candidateUserId } },
                    relations: ["candidat"],
                });
                if (!ownedSession)
                    throw new HttpError_1.HttpError(404, "Session not found");
                session.candidat = ownedSession.candidat;
                if (session.testCategory !== TestCategory_1.TestCategory.MAIN_TEST) {
                    throw new HttpError_1.HttpError(400, "Evaluation is only available for MAIN_TEST sessions");
                }
                if (session.status !== SessionStatus_1.SessionStatus.COMPLETED) {
                    throw new HttpError_1.HttpError(409, "Only completed sessions can be evaluated");
                }
                const evaluation = session.mainTestEvaluation ?? (0, Session_1.createInitialMainTestEvaluation)();
                if (evaluation.evaluationStatus === MainTestEvaluationStatus_1.MainTestEvaluationStatus.COMPLETED) {
                    session.mainTestEvaluation = evaluation;
                    return { session, alreadyEvaluated: true };
                }
                if (evaluation.evaluationStatus === MainTestEvaluationStatus_1.MainTestEvaluationStatus.PROCESSING) {
                    throw new HttpError_1.HttpError(409, "Evaluation is already in progress");
                }
                session.mainTestEvaluation = { ...evaluation, evaluationStatus: MainTestEvaluationStatus_1.MainTestEvaluationStatus.PROCESSING };
                await repository.update(session.id, { mainTestEvaluation: session.mainTestEvaluation });
                return { session, alreadyEvaluated: false };
            });
        };
        this.loadQuestions = async (sessionId) => {
            return data_source_1.AppDataSource.getRepository(SessionQuestion_1.SessionQuestion).find({
                where: { sessionId },
                relations: ["question", "question.options", "SessionAnswers"],
                order: { order: "ASC" },
            });
        };
        this.saveEvaluation = async (sessionId, evaluation) => {
            const result = await data_source_1.AppDataSource.getRepository(Session_1.Session).update(sessionId, { mainTestEvaluation: evaluation });
            if (!result.affected)
                throw new Error("Session evaluation record was not found");
        };
        this.dependencies = {
            claimSession: dependencies?.claimSession ?? this.claimSession,
            loadQuestions: dependencies?.loadQuestions ?? this.loadQuestions,
            saveEvaluation: dependencies?.saveEvaluation ?? this.saveEvaluation,
            qcmEvaluator: dependencies?.qcmEvaluator ?? QcmEvaluationService_1.qcmEvaluationService,
            textEvaluator: dependencies?.textEvaluator ?? TextEvaluationService_1.textEvaluationService,
            writingEvaluator: dependencies?.writingEvaluator ?? WritingEvaluationService_1.writingEvaluationService,
            mediaEvaluator: dependencies?.mediaEvaluator ?? MediaEvaluationService_1.mediaEvaluationService,
            scoringService: dependencies?.scoringService ?? MainTestScoringService_1.mainTestScoringService,
        };
    }
    async evaluate(sessionId, candidateUserId) {
        validateSessionId(sessionId);
        if (!Number.isInteger(candidateUserId) || candidateUserId <= 0)
            throw new HttpError_1.HttpError(401, "Unauthorized");
        const claim = await this.dependencies.claimSession(sessionId, candidateUserId);
        const session = claim.session;
        if (session.testCategory !== TestCategory_1.TestCategory.MAIN_TEST) {
            throw new HttpError_1.HttpError(400, "Evaluation is only available for MAIN_TEST sessions");
        }
        if (session.candidat?.userId !== candidateUserId)
            throw new HttpError_1.HttpError(404, "Session not found");
        if (session.status !== SessionStatus_1.SessionStatus.COMPLETED) {
            throw new HttpError_1.HttpError(409, "Only completed sessions can be evaluated");
        }
        if (claim.alreadyEvaluated) {
            return session.mainTestEvaluation ?? (0, Session_1.createInitialMainTestEvaluation)();
        }
        let evaluation = session.mainTestEvaluation ?? (0, Session_1.createInitialMainTestEvaluation)();
        const questionResultById = new Map(evaluation.questionResults.map((result) => [result.sessionQuestionId, result]));
        try {
            if (!session.programSnapshot) {
                evaluation = {
                    ...evaluation,
                    evaluationStatus: MainTestEvaluationStatus_1.MainTestEvaluationStatus.FAILED,
                    evaluatedAt: new Date().toISOString(),
                };
                await this.dependencies.saveEvaluation(session.id, evaluation);
                throw new HttpError_1.HttpError(409, "The session program snapshot is unavailable");
            }
            const sessionQuestions = await this.dependencies.loadQuestions(session.id);
            console.info("MAIN_TEST evaluation started", { sessionId: session.id, questionCount: sessionQuestions.length });
            for (const sessionQuestion of sessionQuestions) {
                const previousResult = questionResultById.get(sessionQuestion.id);
                if (previousResult?.evaluationStatus === MainTestEvaluationStatus_1.MainTestEvaluationStatus.COMPLETED
                    && previousResult.questionType === sessionQuestion.question.questionType) {
                    continue;
                }
                const answer = [...(sessionQuestion.SessionAnswers ?? [])]
                    .sort((left, right) => right.id - left.id)[0];
                let questionResult;
                if (!answer) {
                    const failureMessage = `Question ${sessionQuestion.order} has no submitted answer.`;
                    questionResult = previousResult?.evaluationStatus === MainTestEvaluationStatus_1.MainTestEvaluationStatus.PARTIAL
                        ? retainPartialResult(previousResult, failureMessage)
                        : failedQuestionResult(sessionQuestion, undefined, failureMessage);
                }
                else {
                    try {
                        questionResult = await this.evaluateQuestion(session, sessionQuestion, answer);
                    }
                    catch (error) {
                        const failureMessage = `Question ${sessionQuestion.order} failed: ${safeErrorMessage(error)}`;
                        console.error("MAIN_TEST question evaluation failed", {
                            sessionId: session.id,
                            sessionQuestionId: sessionQuestion.id,
                            errorName: error instanceof Error ? error.name : "UnknownError",
                        });
                        if (previousResult?.evaluationStatus === MainTestEvaluationStatus_1.MainTestEvaluationStatus.PARTIAL) {
                            questionResult = retainPartialResult(previousResult, failureMessage);
                        }
                        else {
                            questionResult = failedQuestionResult(sessionQuestion, answer, failureMessage);
                        }
                    }
                    if (questionResult.evaluationStatus === MainTestEvaluationStatus_1.MainTestEvaluationStatus.FAILED
                        && previousResult?.evaluationStatus === MainTestEvaluationStatus_1.MainTestEvaluationStatus.PARTIAL) {
                        questionResult = retainPartialResult(previousResult, questionResult.feedback ?? "The retry failed.");
                    }
                }
                questionResultById.set(sessionQuestion.id, questionResult);
                evaluation = {
                    ...evaluation,
                    evaluationStatus: MainTestEvaluationStatus_1.MainTestEvaluationStatus.PROCESSING,
                    questionResults: sessionQuestions
                        .map((item) => questionResultById.get(item.id))
                        .filter((item) => item !== undefined),
                };
                await this.dependencies.saveEvaluation(session.id, evaluation);
            }
            const questionResults = sessionQuestions.map((item) => questionResultById.get(item.id)).filter((item) => item !== undefined);
            const scoring = this.dependencies.scoringService.score(session.programSnapshot, questionResults, evaluation.questionCriteriaMappings);
            evaluation = {
                ...evaluation,
                ...scoring,
                evaluatedAt: new Date().toISOString(),
            };
            await this.dependencies.saveEvaluation(session.id, evaluation);
            console.info("MAIN_TEST evaluation finished", {
                sessionId: session.id,
                evaluationStatus: evaluation.evaluationStatus,
            });
            return evaluation;
        }
        catch (error) {
            if (error instanceof HttpError_1.HttpError && error.status === 409 && !session.programSnapshot)
                throw error;
            console.error("MAIN_TEST evaluation could not be completed", {
                sessionId: session.id,
                errorName: error instanceof Error ? error.name : "UnknownError",
            });
            evaluation = {
                ...evaluation,
                evaluationStatus: questionResultById.size > 0 ? MainTestEvaluationStatus_1.MainTestEvaluationStatus.PARTIAL : MainTestEvaluationStatus_1.MainTestEvaluationStatus.FAILED,
                questionResults: [...questionResultById.values()],
                evaluatedAt: new Date().toISOString(),
            };
            await this.dependencies.saveEvaluation(session.id, evaluation).catch((saveError) => {
                console.error("MAIN_TEST evaluation failure status could not be persisted", {
                    sessionId: session.id,
                    errorName: saveError instanceof Error ? saveError.name : "UnknownError",
                });
            });
            throw new HttpError_1.HttpError(500, "MAIN_TEST evaluation could not be completed. Please retry.");
        }
    }
    retry(sessionId, candidateUserId) {
        return this.evaluate(sessionId, candidateUserId);
    }
    async getEvaluation(sessionId, userId, role) {
        validateSessionId(sessionId);
        if (!Number.isInteger(userId) || userId <= 0)
            throw new HttpError_1.HttpError(401, "Unauthorized");
        if (!["CANDIDAT", "JURY", "ADMIN"].includes(role))
            throw new HttpError_1.HttpError(403, "Access denied");
        const repository = data_source_1.AppDataSource.getRepository(Session_1.Session);
        const session = await repository.findOne({
            where: role === "CANDIDAT" ? { id: sessionId, candidat: { userId } } : { id: sessionId },
            ...(role === "CANDIDAT" ? { relations: ["candidat"] } : {}),
        });
        if (!session || (role === "CANDIDAT" && session.candidat?.userId !== userId)) {
            throw new HttpError_1.HttpError(404, "Session not found");
        }
        if (session.testCategory !== TestCategory_1.TestCategory.MAIN_TEST)
            throw new HttpError_1.HttpError(404, "Session not found");
        if (session.status !== SessionStatus_1.SessionStatus.COMPLETED)
            throw new HttpError_1.HttpError(409, "Session is not completed");
        const evaluation = session.mainTestEvaluation ?? (0, Session_1.createInitialMainTestEvaluation)();
        const sessionQuestions = await data_source_1.AppDataSource.getRepository(SessionQuestion_1.SessionQuestion).find({
            where: { sessionId },
            relations: ["question", "question.options", "SessionAnswers"],
            order: { order: "ASC" },
        });
        return toApiResponse(session, evaluation, sessionQuestions);
    }
    async submitJuryEvaluation(sessionId, userId, role, requestBody) {
        validateSessionId(sessionId);
        if (!Number.isInteger(userId) || userId <= 0)
            throw new HttpError_1.HttpError(401, "Unauthorized");
        if (role !== "JURY" && role !== "ADMIN")
            throw new HttpError_1.HttpError(403, "Access denied");
        const request = validateJuryRequest(requestBody);
        const result = await data_source_1.AppDataSource.transaction(async (manager) => {
            const repository = manager.getRepository(Session_1.Session);
            const session = await repository.findOne({
                where: { id: sessionId },
                lock: { mode: "pessimistic_write" },
            });
            if (!session || session.testCategory !== TestCategory_1.TestCategory.MAIN_TEST) {
                throw new HttpError_1.HttpError(404, "Session not found");
            }
            if (session.status !== SessionStatus_1.SessionStatus.COMPLETED)
                throw new HttpError_1.HttpError(409, "Session is not completed");
            const current = session.mainTestEvaluation;
            if (!current || current.evaluationStatus === MainTestEvaluationStatus_1.MainTestEvaluationStatus.PENDING) {
                throw new HttpError_1.HttpError(404, "Evaluation is not available");
            }
            if (current.evaluationStatus === MainTestEvaluationStatus_1.MainTestEvaluationStatus.PROCESSING) {
                throw new HttpError_1.HttpError(409, "Evaluation is currently processing");
            }
            if (request.action === "VALIDATE"
                && current.evaluationStatus !== MainTestEvaluationStatus_1.MainTestEvaluationStatus.COMPLETED
                && current.evaluationStatus !== MainTestEvaluationStatus_1.MainTestEvaluationStatus.PARTIAL) {
                throw new HttpError_1.HttpError(409, "Only a completed or partial evaluation can be validated");
            }
            const updated = {
                ...current,
                juryStatus: request.action === "VALIDATE" ? "VALIDATED" : "EVALUATED",
                juryComment: request.action === "EVALUATE"
                    ? request.comment || null
                    : request.comment ?? current.juryComment,
                juryScore: request.action === "EVALUATE" ? request.score : current.juryScore,
            };
            await repository.update(session.id, { mainTestEvaluation: updated });
            return { session, evaluation: updated };
        });
        const sessionQuestions = await data_source_1.AppDataSource.getRepository(SessionQuestion_1.SessionQuestion).find({
            where: { sessionId },
            relations: ["question", "question.options", "SessionAnswers"],
            order: { order: "ASC" },
        });
        return toApiResponse(result.session, result.evaluation, sessionQuestions);
    }
    async evaluateQuestion(session, sessionQuestion, answer) {
        const snapshot = session.programSnapshot;
        const mapping = session.mainTestEvaluation?.questionCriteriaMappings?.find((item) => item.sessionQuestionId === sessionQuestion.id);
        const criterionIds = [...new Set(mapping?.criterionIds ?? [])];
        let result;
        switch (sessionQuestion.question.questionType) {
            case QuestionType_1.QuestionType.QCM:
                result = this.dependencies.qcmEvaluator.evaluate(sessionQuestion, answer, snapshot, criterionIds);
                break;
            case QuestionType_1.QuestionType.QROC:
                if (!answer.textAnswer?.trim())
                    throw new HttpError_1.HttpError(422, "The text answer is empty");
                result = await this.dependencies.textEvaluator.evaluate(sessionQuestion, answer, session.language, snapshot, criterionIds);
                break;
            case QuestionType_1.QuestionType.WRITING:
                if (!answer.textAnswer?.trim())
                    throw new HttpError_1.HttpError(422, "The writing answer is empty");
                result = await this.dependencies.writingEvaluator.evaluate(sessionQuestion, answer, session.language, snapshot, criterionIds);
                break;
            case QuestionType_1.QuestionType.MEDIA:
                result = toMediaQuestionResult(sessionQuestion, answer, await this.dependencies.mediaEvaluator.evaluate(session.id, sessionQuestion.id, session.candidat.userId), session);
                break;
            default:
                throw new HttpError_1.HttpError(422, "This question type is not supported for MAIN_TEST evaluation");
        }
        if (result.sessionQuestionId !== sessionQuestion.id || result.questionType !== sessionQuestion.question.questionType) {
            throw new HttpError_1.HttpError(502, "The question evaluator returned a mismatched result");
        }
        return result;
    }
}
exports.MainTestEvaluationService = MainTestEvaluationService;
exports.mainTestEvaluationService = new MainTestEvaluationService();
