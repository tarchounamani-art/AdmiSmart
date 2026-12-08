import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  MainTestCriterionEvaluation,
  MainTestQuestionEvaluation,
  SessionProgramSnapshot,
} from "../../entity/Session";
import { MainTestEvaluationStatus } from "../../enums/MainTestEvaluationStatus";
import {
  InvalidMainTestScoringInputError,
  MainTestScoringService,
} from "./MainTestScoringService";

type SnapshotDimensionInput = {
  id: number;
  name: string;
  weight?: number;
  criteria?: Array<{ id: number; name: string; weight?: number }>;
};

function makeSnapshot(dimensions: SnapshotDimensionInput[]): SessionProgramSnapshot {
  return {
    id: 1,
    name: "Snapshot",
    description: null,
    createdAt: null,
    updatedAt: null,
    programDimensions: dimensions.map((dimension) => ({
      programId: 1,
      dimensionId: dimension.id,
      dimensionWeight: dimension.weight ?? 1,
      dimensionName: dimension.name,
      dimensionDescription: null,
      dimension: {
        id: dimension.id,
        name: dimension.name,
        description: null,
        isActive: true,
        createdAt: null,
        updatedAt: null,
      },
      criteria: (dimension.criteria ?? []).map((criterion, index) => ({
        programId: 1,
        dimensionId: dimension.id,
        criterionId: criterion.id,
        criteriaWeight: criterion.weight ?? 1,
        order: index,
        isActive: true,
        criterion: {
          id: criterion.id,
          name: criterion.name,
          description: null,
          isActive: true,
        },
      })),
    })),
  };
}

function questionResult(
  sessionQuestionId: number,
  criteria: Array<{ id: number; score: number | null; status?: string; feedback?: string }>,
  options: Partial<MainTestQuestionEvaluation> = {},
): MainTestQuestionEvaluation {
  const criterionEvaluations: MainTestCriterionEvaluation[] = criteria.map((criterion) => ({
    criterionId: criterion.id,
    criterionName: `Criterion ${criterion.id}`,
    score: criterion.score,
    weight: 1,
    status: criterion.status ?? "ASSESSED",
    feedback: criterion.feedback ?? `Feedback for ${criterion.id}`,
  }));
  return {
    sessionQuestionId,
    candidateAnswerId: sessionQuestionId,
    questionType: "WRITING" as MainTestQuestionEvaluation["questionType"],
    score: 50,
    feedback: `Question feedback ${sessionQuestionId}`,
    evidence: [],
    criterionEvaluations,
    evaluationStatus: MainTestEvaluationStatus.COMPLETED,
    ...options,
  };
}

test("uses equal question weights when question weights are absent", () => {
  const result = new MainTestScoringService().score(
    makeSnapshot([{ id: 10, name: "Dimension", criteria: [{ id: 101, name: "Criterion" }] }]),
    [
      questionResult(1, [{ id: 101, score: 40 }]),
      questionResult(2, [{ id: 101, score: 80 }]),
    ],
  );

  assert.equal(result.criterionScores[0].score, 60);
  assert.equal(result.globalScore, 60);
  assert.equal(result.evaluationStatus, MainTestEvaluationStatus.COMPLETED);
});

test("uses question weights when provided", () => {
  const result = new MainTestScoringService().score(
    makeSnapshot([{ id: 10, name: "Dimension", criteria: [{ id: 101, name: "Criterion" }] }]),
    [
      questionResult(1, [{ id: 101, score: 40 }], { questionWeight: 1 }),
      questionResult(2, [{ id: 101, score: 80 }], { questionWeight: 3 }),
    ],
  );

  assert.equal(result.criterionScores[0].score, 70);
});

test("uses criteriaWeight to calculate a dimension score", () => {
  const result = new MainTestScoringService().score(
    makeSnapshot([{
      id: 10,
      name: "Dimension",
      criteria: [
        { id: 101, name: "Heavy", weight: 3 },
        { id: 102, name: "Light", weight: 1 },
      ],
    }]),
    [questionResult(1, [{ id: 101, score: 80 }, { id: 102, score: 20 }])],
  );

  assert.equal(result.dimensionScores[0].score, 65);
});

test("uses dimensionWeight to calculate the global score", () => {
  const result = new MainTestScoringService().score(
    makeSnapshot([
      { id: 10, name: "Heavy", weight: 3, criteria: [{ id: 101, name: "A" }] },
      { id: 20, name: "Light", weight: 1, criteria: [{ id: 201, name: "B" }] },
    ]),
    [questionResult(1, [{ id: 101, score: 80 }, { id: 201, score: 20 }])],
  );

  assert.equal(result.globalScore, 65);
});

test("excludes missing criteria from denominators and reports them as not assessed", () => {
  const result = new MainTestScoringService().score(
    makeSnapshot([{
      id: 10,
      name: "Dimension",
      criteria: [
        { id: 101, name: "Assessed", weight: 3 },
        { id: 102, name: "Missing", weight: 1 },
      ],
    }]),
    [questionResult(1, [{ id: 101, score: 72 }])],
  );

  assert.equal(result.dimensionScores[0].score, 72);
  assert.equal(result.criterionScores[1].score, null);
  assert.equal(result.criterionScores[1].status, "NOT_ASSESSED");
  assert.equal(result.evaluationStatus, MainTestEvaluationStatus.PARTIAL);
});

test("marks incomplete questions as partial while retaining their statuses", () => {
  const partialQuestion = questionResult(1, [{ id: 101, score: 60 }], {
    evaluationStatus: MainTestEvaluationStatus.PARTIAL,
  });
  const result = new MainTestScoringService().score(
    makeSnapshot([{ id: 10, name: "Dimension", criteria: [{ id: 101, name: "Criterion" }] }]),
    [partialQuestion],
  );

  assert.equal(result.evaluationStatus, MainTestEvaluationStatus.PARTIAL);
  assert.equal(result.questionResults[0].evaluationStatus, MainTestEvaluationStatus.PARTIAL);
  assert.equal(result.globalScore, 60);
});

test("keeps an explicit zero score as an assessed result", () => {
  const result = new MainTestScoringService().score(
    makeSnapshot([{ id: 10, name: "Dimension", criteria: [{ id: 101, name: "Criterion" }] }]),
    [questionResult(1, [{ id: 101, score: 0 }])],
  );

  assert.equal(result.criterionScores[0].score, 0);
  assert.equal(result.globalScore, 0);
  assert.equal(result.criterionScores[0].status, "ASSESSED");
});

test("returns null scores for empty dimensions without dividing by zero", () => {
  const result = new MainTestScoringService().score(makeSnapshot([{ id: 10, name: "Empty" }]), []);

  assert.equal(result.dimensionScores[0].score, null);
  assert.equal(result.globalScore, null);
  assert.equal(result.evaluationStatus, MainTestEvaluationStatus.PARTIAL);
});

test("rejects negative snapshot weights", () => {
  assert.throws(
    () => new MainTestScoringService().score(
      makeSnapshot([{ id: 10, name: "Dimension", weight: -1, criteria: [{ id: 101, name: "Criterion" }] }]),
      [],
    ),
    InvalidMainTestScoringInputError,
  );
});

test("does not count the same question twice for one criterion", () => {
  const result = new MainTestScoringService().score(
    makeSnapshot([{ id: 10, name: "Dimension", criteria: [{ id: 101, name: "Criterion" }] }]),
    [
      questionResult(1, [{ id: 101, score: 40 }, { id: 101, score: 100 }]),
      questionResult(2, [{ id: 101, score: 80 }]),
    ],
  );

  assert.equal(result.criterionScores[0].score, 60);
});

test("uses the frozen criteriaWeight independently when a criterion belongs to multiple dimensions", () => {
  const result = new MainTestScoringService().score(
    makeSnapshot([
      { id: 10, name: "First", weight: 1, criteria: [{ id: 101, name: "Shared", weight: 1 }] },
      { id: 20, name: "Second", weight: 1, criteria: [{ id: 101, name: "Shared", weight: 3 }] },
    ]),
    [questionResult(1, [{ id: 101, score: 60 }])],
  );

  assert.equal(result.criterionScores.length, 1);
  assert.deepEqual(result.dimensionScores.map((dimension) => dimension.score), [60, 60]);
  assert.deepEqual(result.dimensionScores.map((dimension) => dimension.criterionScores[0].weight), [1, 3]);
});

test("derives strengths and improvements from criterion feedback", () => {
  const result = new MainTestScoringService().score(
    makeSnapshot([{ id: 10, name: "Dimension", criteria: [{ id: 101, name: "Criterion" }] }]),
    [questionResult(1, [{ id: 101, score: 85, feedback: "Clear reasoning." }], {
      strengths: ["The response explains its reasoning clearly."],
      improvements: ["Add a concrete example."],
    })],
  );

  assert.deepEqual(result.strengths, ["The response explains its reasoning clearly."]);
  assert.deepEqual(result.improvements, ["Add a concrete example."]);
});