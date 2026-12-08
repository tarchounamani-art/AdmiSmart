"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mainTestScoringService = exports.MainTestScoringService = exports.InvalidMainTestScoringInputError = void 0;
const MainTestEvaluationStatus_1 = require("../../enums/MainTestEvaluationStatus");
class InvalidMainTestScoringInputError extends Error {
    constructor(message) {
        super(message);
        this.name = "InvalidMainTestScoringInputError";
    }
}
exports.InvalidMainTestScoringInputError = InvalidMainTestScoringInputError;
const NOT_ASSESSED = "NOT_ASSESSED";
function validateWeight(weight, label) {
    if (typeof weight !== "number" || !Number.isFinite(weight) || weight < 0) {
        throw new InvalidMainTestScoringInputError(`${label} must be a finite non-negative number`);
    }
    return weight;
}
function validateScore(score, label) {
    if (!Number.isFinite(score) || score < 0 || score > 100) {
        throw new InvalidMainTestScoringInputError(`${label} must be between 0 and 100`);
    }
}
function weightedAverage(values) {
    const denominator = values.reduce((total, item) => total + item.weight, 0);
    if (denominator <= 0)
        return null;
    return values.reduce((total, item) => total + item.score * item.weight, 0) / denominator;
}
function uniqueFeedback(values) {
    const seen = new Set();
    return values.filter((value) => {
        const feedback = value.trim();
        const key = feedback.toLocaleLowerCase();
        if (!feedback || seen.has(key))
            return false;
        seen.add(key);
        return true;
    });
}
class MainTestScoringService {
    score(programSnapshot, questionResults, questionCriteriaMappings = []) {
        const snapshotCriteria = new Map();
        for (const dimension of programSnapshot.programDimensions) {
            validateWeight(dimension.dimensionWeight, `Dimension ${dimension.dimensionId} weight`);
            for (const criterion of dimension.criteria) {
                validateWeight(criterion.criteriaWeight, `Criterion ${criterion.criterionId} weight`);
                if (!snapshotCriteria.has(criterion.criterionId)) {
                    snapshotCriteria.set(criterion.criterionId, {
                        name: criterion.criterion.name,
                        weight: criterion.criteriaWeight,
                    });
                }
            }
        }
        const expectedCriteriaByQuestion = new Map();
        for (const mapping of questionCriteriaMappings) {
            const expectedCriteria = expectedCriteriaByQuestion.get(mapping.sessionQuestionId) ?? new Set();
            for (const criterionId of mapping.criterionIds) {
                if (!snapshotCriteria.has(criterionId)) {
                    throw new InvalidMainTestScoringInputError(`Criterion ${criterionId} is not in the program snapshot`);
                }
                expectedCriteria.add(criterionId);
            }
            expectedCriteriaByQuestion.set(mapping.sessionQuestionId, expectedCriteria);
        }
        const questionById = new Map();
        const resultsByCriterion = new Map();
        let hasMissingComponents = false;
        const strengths = [];
        const improvements = [];
        for (const question of questionResults) {
            if (question.score !== null)
                validateScore(question.score, `Question ${question.sessionQuestionId} score`);
            const questionWeight = question.questionWeight == null
                ? null
                : validateWeight(question.questionWeight, `Question ${question.sessionQuestionId} weight`);
            if (!questionById.has(question.sessionQuestionId))
                questionById.set(question.sessionQuestionId, question);
            if (question.evaluationStatus !== MainTestEvaluationStatus_1.MainTestEvaluationStatus.COMPLETED)
                hasMissingComponents = true;
            if (question.evaluationStatus !== MainTestEvaluationStatus_1.MainTestEvaluationStatus.COMPLETED
                && question.evaluationStatus !== MainTestEvaluationStatus_1.MainTestEvaluationStatus.PARTIAL) {
                continue;
            }
            strengths.push(...(question.strengths ?? []));
            improvements.push(...(question.improvements ?? []));
            const seenCriteria = new Set();
            for (const evaluation of question.criterionEvaluations) {
                if (seenCriteria.has(evaluation.criterionId))
                    continue;
                seenCriteria.add(evaluation.criterionId);
                if (!snapshotCriteria.has(evaluation.criterionId)) {
                    throw new InvalidMainTestScoringInputError(`Criterion ${evaluation.criterionId} is not in the program snapshot`);
                }
                if (evaluation.score !== null) {
                    validateScore(evaluation.score, `Criterion ${evaluation.criterionId} score`);
                }
                if (evaluation.status.toUpperCase() === NOT_ASSESSED || evaluation.score === null)
                    continue;
                const byQuestion = resultsByCriterion.get(evaluation.criterionId) ?? new Map();
                if (!byQuestion.has(question.sessionQuestionId)) {
                    const result = {
                        questionId: question.sessionQuestionId,
                        score: evaluation.score,
                        questionWeight,
                        feedback: evaluation.feedback,
                        evidence: evaluation.evidence ?? [],
                    };
                    byQuestion.set(question.sessionQuestionId, result);
                }
                resultsByCriterion.set(evaluation.criterionId, byQuestion);
            }
        }
        for (const [questionId, expectedCriteria] of expectedCriteriaByQuestion) {
            const result = questionById.get(questionId);
            if (!result) {
                hasMissingComponents = true;
                continue;
            }
            for (const criterionId of expectedCriteria) {
                const criterionResult = resultsByCriterion.get(criterionId)?.get(questionId);
                if (!criterionResult)
                    hasMissingComponents = true;
            }
        }
        const criterionScoreById = new Map();
        for (const [criterionId, criterion] of snapshotCriteria) {
            const available = [...(resultsByCriterion.get(criterionId)?.values() ?? [])];
            const score = weightedAverage(available.map((result) => ({
                score: result.score,
                weight: result.questionWeight ?? 1,
            })));
            const feedback = uniqueFeedback(available.map((result) => result.feedback ?? "")).join("; ") || null;
            const evidence = uniqueFeedback(available.flatMap((result) => result.evidence));
            const criterionScore = {
                criterionId,
                criterionName: criterion.name,
                score,
                weight: criterion.weight,
                status: score === null ? NOT_ASSESSED : "ASSESSED",
                feedback,
                evidence,
            };
            criterionScoreById.set(criterionId, criterionScore);
            if (score === null)
                hasMissingComponents = true;
        }
        const dimensionScores = programSnapshot.programDimensions.map((dimension) => {
            const dimensionCriteria = dimension.criteria.map((criterion) => ({
                ...criterionScoreById.get(criterion.criterionId),
                weight: criterion.criteriaWeight,
            }));
            const available = dimensionCriteria
                .filter((criterion) => criterion.status.toUpperCase() !== NOT_ASSESSED && criterion.score !== null)
                .map((criterion) => ({ score: criterion.score, weight: criterion.weight }));
            const score = weightedAverage(available);
            if (score === null)
                hasMissingComponents = true;
            return {
                dimensionId: dimension.dimensionId,
                dimensionName: dimension.dimensionName,
                score,
                weight: dimension.dimensionWeight,
                criterionScores: dimensionCriteria,
            };
        });
        const globalScore = weightedAverage(dimensionScores
            .filter((dimension) => dimension.score !== null)
            .map((dimension) => ({ score: dimension.score, weight: dimension.weight })));
        if (globalScore === null)
            hasMissingComponents = true;
        return {
            questionResults,
            criterionScores: [...criterionScoreById.values()],
            dimensionScores,
            globalScore,
            strengths: uniqueFeedback(strengths),
            improvements: uniqueFeedback(improvements),
            evaluationStatus: hasMissingComponents ? MainTestEvaluationStatus_1.MainTestEvaluationStatus.PARTIAL : MainTestEvaluationStatus_1.MainTestEvaluationStatus.COMPLETED,
        };
    }
}
exports.MainTestScoringService = MainTestScoringService;
exports.mainTestScoringService = new MainTestScoringService();
