"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.evaluateWithPythonTextService = evaluateWithPythonTextService;
const MainTestEvaluationStatus_1 = require("../../enums/MainTestEvaluationStatus");
const QuestionType_1 = require("../../enums/QuestionType");
const HttpError_1 = require("../../utils/HttpError");
function evaluationUrl(endpoint) {
    const override = endpoint === "evaluate-text-answer"
        ? process.env.PYTHON_AI_TEXT_EVALUATION_URL
        : process.env.PYTHON_AI_WRITING_EVALUATION_URL;
    if (override)
        return override;
    const baseUrl = process.env.PYTHON_AI_SERVICE_URL || "http://localhost:8001/generate-questions";
    return `${baseUrl.replace(/\/generate-questions\/?$/, "").replace(/\/$/, "")}/${endpoint}`;
}
function isStringArray(value) {
    return Array.isArray(value) && value.every((item) => typeof item === "string");
}
function isValidResult(value, criterionIds) {
    if (!value || typeof value !== "object")
        return false;
    const result = value;
    const criterionEvaluations = result.criterionEvaluations;
    const expectedIds = new Set(criterionIds);
    if (!Array.isArray(criterionEvaluations))
        return false;
    const returnedIds = criterionEvaluations.map((item) => item?.criterionId);
    return Number.isInteger(result.score)
        && result.score >= 0
        && result.score <= 100
        && typeof result.feedback === "string"
        && isStringArray(result.evidence)
        && isStringArray(result.strengths)
        && isStringArray(result.improvements)
        && returnedIds.length === expectedIds.size
        && new Set(returnedIds).size === returnedIds.length
        && returnedIds.every((id) => Number.isInteger(id) && expectedIds.has(id))
        && criterionEvaluations.every((item) => {
            if (!item || typeof item !== "object")
                return false;
            const criterion = item;
            return Number.isInteger(criterion.score)
                && criterion.score >= 0
                && criterion.score <= 100
                && typeof criterion.feedback === "string"
                && isStringArray(criterion.evidence);
        });
}
async function evaluateWithPythonTextService(context, mode) {
    const { sessionQuestion, answer, programSnapshot, criterionIds } = context;
    const question = sessionQuestion.question;
    const mappedIds = new Set(criterionIds);
    const dimensions = programSnapshot.programDimensions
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
    const request = mode === "QROC"
        ? {
            questionStatement: question.text,
            questionType: "QROC",
            textAnswer: answer.textAnswer ?? "",
            expectedAnswer: question.expectation,
            expectation: question.expectation,
            dimensions,
            criterionIds,
        }
        : {
            questionStatement: question.text,
            textAnswer: answer.textAnswer ?? "",
            expectedAnswer: question.expectation,
            expectation: question.expectation,
            requiredLanguage: context.language,
            minLength: question.minLength,
            maxLength: question.maxLength,
            dimensions,
            criterionIds,
        };
    let response;
    try {
        response = await fetch(evaluationUrl(mode === "QROC" ? "evaluate-text-answer" : "evaluate-writing-answer"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(request),
            signal: AbortSignal.timeout(360000),
        });
    }
    catch (error) {
        console.error("MAIN_TEST text evaluation request failed", {
            sessionQuestionId: sessionQuestion.id,
            errorName: error instanceof Error ? error.name : "UnknownError",
        });
        throw new HttpError_1.HttpError(503, "The AI evaluation service is unavailable. Please retry.");
    }
    if (!response.ok) {
        console.error("MAIN_TEST text evaluation service returned an error", {
            sessionQuestionId: sessionQuestion.id,
            status: response.status,
        });
        throw new HttpError_1.HttpError(502, "The AI evaluation service could not evaluate this answer. Please retry.");
    }
    let result;
    try {
        result = await response.json();
    }
    catch {
        throw new HttpError_1.HttpError(502, "The AI evaluation service returned an invalid response. Please retry.");
    }
    if (!isValidResult(result, criterionIds)) {
        throw new HttpError_1.HttpError(502, "The AI evaluation service returned an invalid evaluation. Please retry.");
    }
    const snapshotCriteria = new Map(programSnapshot.programDimensions.flatMap((dimension) => dimension.criteria)
        .map((criterion) => [criterion.criterionId, criterion]));
    const criterionEvaluations = result.criterionEvaluations.map((evaluation) => {
        const snapshotCriterion = snapshotCriteria.get(evaluation.criterionId);
        return {
            criterionId: evaluation.criterionId,
            criterionName: snapshotCriterion.criterion.name,
            score: evaluation.score,
            weight: snapshotCriterion.criteriaWeight,
            status: "ASSESSED",
            feedback: evaluation.feedback,
            evidence: evaluation.evidence,
        };
    });
    return {
        sessionQuestionId: sessionQuestion.id,
        candidateAnswerId: answer.id,
        questionType: mode === "QROC" ? QuestionType_1.QuestionType.QROC : QuestionType_1.QuestionType.WRITING,
        score: result.score,
        feedback: result.feedback,
        evidence: result.evidence,
        criterionEvaluations,
        strengths: result.strengths,
        improvements: result.improvements,
        evaluationStatus: MainTestEvaluationStatus_1.MainTestEvaluationStatus.COMPLETED,
    };
}
