import {
  MainTestCriterionEvaluation,
  MainTestDimensionEvaluation,
  MainTestQuestionCriteriaMapping,
  MainTestQuestionEvaluation,
  SessionProgramSnapshot,
} from "../../entity/Session";
import { MainTestEvaluationStatus } from "../../enums/MainTestEvaluationStatus";

export type MainTestScoringResult = {
  questionResults: MainTestQuestionEvaluation[];
  criterionScores: MainTestCriterionEvaluation[];
  dimensionScores: MainTestDimensionEvaluation[];
  globalScore: number | null;
  strengths: string[];
  improvements: string[];
  evaluationStatus: MainTestEvaluationStatus.COMPLETED | MainTestEvaluationStatus.PARTIAL;
};

export class InvalidMainTestScoringInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidMainTestScoringInputError";
  }
}

type ValidCriterionResult = {
  questionId: number;
  score: number;
  questionWeight: number | null;
  feedback: string | null;
  evidence: string[];
};

const NOT_ASSESSED = "NOT_ASSESSED";

function validateWeight(weight: number | null | undefined, label: string): number {
  if (typeof weight !== "number" || !Number.isFinite(weight) || weight < 0) {
    throw new InvalidMainTestScoringInputError(`${label} must be a finite non-negative number`);
  }
  return weight;
}

function validateScore(score: number, label: string): void {
  if (!Number.isFinite(score) || score < 0 || score > 100) {
    throw new InvalidMainTestScoringInputError(`${label} must be between 0 and 100`);
  }
}

function weightedAverage(values: Array<{ score: number; weight: number }>): number | null {
  const denominator = values.reduce((total, item) => total + item.weight, 0);
  if (denominator <= 0) return null;
  return values.reduce((total, item) => total + item.score * item.weight, 0) / denominator;
}

function uniqueFeedback(values: string[]): string[] {
  const seen = new Set<string>();
  return values.filter((value) => {
    const feedback = value.trim();
    const key = feedback.toLocaleLowerCase();
    if (!feedback || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export class MainTestScoringService {
  score(
    programSnapshot: SessionProgramSnapshot,
    questionResults: MainTestQuestionEvaluation[],
    questionCriteriaMappings: MainTestQuestionCriteriaMapping[] = [],
  ): MainTestScoringResult {
    const snapshotCriteria = new Map<number, { name: string; weight: number }>();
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

    const expectedCriteriaByQuestion = new Map<number, Set<number>>();
    for (const mapping of questionCriteriaMappings) {
      const expectedCriteria = expectedCriteriaByQuestion.get(mapping.sessionQuestionId) ?? new Set<number>();
      for (const criterionId of mapping.criterionIds) {
        if (!snapshotCriteria.has(criterionId)) {
          throw new InvalidMainTestScoringInputError(`Criterion ${criterionId} is not in the program snapshot`);
        }
        expectedCriteria.add(criterionId);
      }
      expectedCriteriaByQuestion.set(mapping.sessionQuestionId, expectedCriteria);
    }

    const questionById = new Map<number, MainTestQuestionEvaluation>();
    const resultsByCriterion = new Map<number, Map<number, ValidCriterionResult>>();
    let hasMissingComponents = false;
    const strengths: string[] = [];
    const improvements: string[] = [];

    for (const question of questionResults) {
      if (question.score !== null) validateScore(question.score, `Question ${question.sessionQuestionId} score`);
      const questionWeight = question.questionWeight == null
        ? null
        : validateWeight(question.questionWeight, `Question ${question.sessionQuestionId} weight`);
      if (!questionById.has(question.sessionQuestionId)) questionById.set(question.sessionQuestionId, question);
      if (question.evaluationStatus !== MainTestEvaluationStatus.COMPLETED) hasMissingComponents = true;

      if (
        question.evaluationStatus !== MainTestEvaluationStatus.COMPLETED
        && question.evaluationStatus !== MainTestEvaluationStatus.PARTIAL
      ) {
        continue;
      }
      strengths.push(...(question.strengths ?? []));
      improvements.push(...(question.improvements ?? []));

      const seenCriteria = new Set<number>();
      for (const evaluation of question.criterionEvaluations) {
        if (seenCriteria.has(evaluation.criterionId)) continue;
        seenCriteria.add(evaluation.criterionId);
        if (!snapshotCriteria.has(evaluation.criterionId)) {
          throw new InvalidMainTestScoringInputError(`Criterion ${evaluation.criterionId} is not in the program snapshot`);
        }
        if (evaluation.score !== null) {
          validateScore(evaluation.score, `Criterion ${evaluation.criterionId} score`);
        }
        if (evaluation.status.toUpperCase() === NOT_ASSESSED || evaluation.score === null) continue;

        const byQuestion = resultsByCriterion.get(evaluation.criterionId) ?? new Map<number, ValidCriterionResult>();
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
        if (!criterionResult) hasMissingComponents = true;
      }
    }

    const criterionScoreById = new Map<number, MainTestCriterionEvaluation>();
    for (const [criterionId, criterion] of snapshotCriteria) {
      const available = [...(resultsByCriterion.get(criterionId)?.values() ?? [])];
      const score = weightedAverage(available.map((result) => ({
        score: result.score,
        weight: result.questionWeight ?? 1,
      })));
      const feedback = uniqueFeedback(available.map((result) => result.feedback ?? "")).join("; ") || null;
      const evidence = uniqueFeedback(available.flatMap((result) => result.evidence));
      const criterionScore: MainTestCriterionEvaluation = {
        criterionId,
        criterionName: criterion.name,
        score,
        weight: criterion.weight,
        status: score === null ? NOT_ASSESSED : "ASSESSED",
        feedback,
        evidence,
      };
      criterionScoreById.set(criterionId, criterionScore);
      if (score === null) hasMissingComponents = true;
    }

    const dimensionScores: MainTestDimensionEvaluation[] = programSnapshot.programDimensions.map((dimension) => {
      const dimensionCriteria = dimension.criteria.map((criterion) => ({
        ...criterionScoreById.get(criterion.criterionId)!,
        weight: criterion.criteriaWeight,
      }));
      const available = dimensionCriteria
        .filter((criterion) => criterion.status.toUpperCase() !== NOT_ASSESSED && criterion.score !== null)
        .map((criterion) => ({ score: criterion.score!, weight: criterion.weight }));
      const score = weightedAverage(available);
      if (score === null) hasMissingComponents = true;
      return {
        dimensionId: dimension.dimensionId,
        dimensionName: dimension.dimensionName,
        score,
        weight: dimension.dimensionWeight,
        criterionScores: dimensionCriteria,
      };
    });

    const globalScore = weightedAverage(
      dimensionScores
        .filter((dimension) => dimension.score !== null)
        .map((dimension) => ({ score: dimension.score!, weight: dimension.weight })),
    );
    if (globalScore === null) hasMissingComponents = true;

    return {
      questionResults,
      criterionScores: [...criterionScoreById.values()],
      dimensionScores,
      globalScore,
      strengths: uniqueFeedback(strengths),
      improvements: uniqueFeedback(improvements),
      evaluationStatus: hasMissingComponents ? MainTestEvaluationStatus.PARTIAL : MainTestEvaluationStatus.COMPLETED,
    };
  }
}

export const mainTestScoringService = new MainTestScoringService();