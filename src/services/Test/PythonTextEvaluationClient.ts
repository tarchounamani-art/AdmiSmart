import { CandidateAnswer } from "../../entity/CandidateAnswer";
import { MainTestCriterionEvaluation, MainTestQuestionEvaluation, SessionProgramSnapshot } from "../../entity/Session";
import { SessionQuestion } from "../../entity/SessionQuestion";
import { Language } from "../../enums/Language";
import { MainTestEvaluationStatus } from "../../enums/MainTestEvaluationStatus";
import { QuestionType } from "../../enums/QuestionType";
import { HttpError } from "../../utils/HttpError";

export type PythonTextEvaluationContext = {
  sessionQuestion: SessionQuestion;
  answer: CandidateAnswer;
  language: Language | null;
  programSnapshot: SessionProgramSnapshot;
  criterionIds: number[];
};

type PythonCriterionResult = {
  criterionId: number;
  score: number;
  feedback: string;
  evidence: string[];
};

type PythonEvaluationResult = {
  score: number;
  feedback: string;
  evidence: string[];
  criterionEvaluations: PythonCriterionResult[];
  strengths: string[];
  improvements: string[];
};

function evaluationUrl(endpoint: "evaluate-text-answer" | "evaluate-writing-answer"): string {
  const override = endpoint === "evaluate-text-answer"
    ? process.env.PYTHON_AI_TEXT_EVALUATION_URL
    : process.env.PYTHON_AI_WRITING_EVALUATION_URL;
  if (override) return override;
  const baseUrl = process.env.PYTHON_AI_SERVICE_URL || "http://localhost:8001/generate-questions";
  return `${baseUrl.replace(/\/generate-questions\/?$/, "").replace(/\/$/, "")}/${endpoint}`;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isValidResult(value: unknown, criterionIds: number[]): value is PythonEvaluationResult {
  if (!value || typeof value !== "object") return false;
  const result = value as Record<string, unknown>;
  const criterionEvaluations = result.criterionEvaluations;
  const expectedIds = new Set(criterionIds);
  if (!Array.isArray(criterionEvaluations)) return false;
  const returnedIds = criterionEvaluations.map((item) => (item as Record<string, unknown>)?.criterionId);

  return Number.isInteger(result.score)
    && (result.score as number) >= 0
    && (result.score as number) <= 100
    && typeof result.feedback === "string"
    && isStringArray(result.evidence)
    && isStringArray(result.strengths)
    && isStringArray(result.improvements)
    && returnedIds.length === expectedIds.size
    && new Set(returnedIds).size === returnedIds.length
    && returnedIds.every((id) => Number.isInteger(id) && expectedIds.has(id as number))
    && criterionEvaluations.every((item) => {
      if (!item || typeof item !== "object") return false;
      const criterion = item as Record<string, unknown>;
      return Number.isInteger(criterion.score)
        && (criterion.score as number) >= 0
        && (criterion.score as number) <= 100
        && typeof criterion.feedback === "string"
        && isStringArray(criterion.evidence);
    });
}

export async function evaluateWithPythonTextService(
  context: PythonTextEvaluationContext,
  mode: "QROC" | "WRITING",
): Promise<MainTestQuestionEvaluation> {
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

  let response: Response;
  try {
    response = await fetch(evaluationUrl(mode === "QROC" ? "evaluate-text-answer" : "evaluate-writing-answer"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(360_000),
    });
  } catch (error) {
    console.error("MAIN_TEST text evaluation request failed", {
      sessionQuestionId: sessionQuestion.id,
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    throw new HttpError(503, "The AI evaluation service is unavailable. Please retry.");
  }

  if (!response.ok) {
    console.error("MAIN_TEST text evaluation service returned an error", {
      sessionQuestionId: sessionQuestion.id,
      status: response.status,
    });
    throw new HttpError(502, "The AI evaluation service could not evaluate this answer. Please retry.");
  }

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new HttpError(502, "The AI evaluation service returned an invalid response. Please retry.");
  }
  if (!isValidResult(result, criterionIds)) {
    throw new HttpError(502, "The AI evaluation service returned an invalid evaluation. Please retry.");
  }

  const snapshotCriteria = new Map(
    programSnapshot.programDimensions.flatMap((dimension) => dimension.criteria)
      .map((criterion) => [criterion.criterionId, criterion] as const),
  );
  const criterionEvaluations: MainTestCriterionEvaluation[] = result.criterionEvaluations.map((evaluation) => {
    const snapshotCriterion = snapshotCriteria.get(evaluation.criterionId)!;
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
    questionType: mode === "QROC" ? QuestionType.QROC : QuestionType.WRITING,
    score: result.score,
    feedback: result.feedback,
    evidence: result.evidence,
    criterionEvaluations,
    strengths: result.strengths,
    improvements: result.improvements,
    evaluationStatus: MainTestEvaluationStatus.COMPLETED,
  };
}