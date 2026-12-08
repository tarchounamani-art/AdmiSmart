"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const node_assert_1 = require("node:assert");
const node_test_1 = require("node:test");
const MainTestEvaluationStatus_1 = require("../../enums/MainTestEvaluationStatus");
const MainTestScoringService_1 = require("./MainTestScoringService");
function makeSnapshot(dimensions) {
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
function questionResult(sessionQuestionId, criteria, options = {}) {
    const criterionEvaluations = criteria.map((criterion) => ({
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
        questionType: "WRITING",
        score: 50,
        feedback: `Question feedback ${sessionQuestionId}`,
        evidence: [],
        criterionEvaluations,
        evaluationStatus: MainTestEvaluationStatus_1.MainTestEvaluationStatus.COMPLETED,
        ...options,
    };
}
(0, node_test_1.test)("uses equal question weights when question weights are absent", () => {
    const result = new MainTestScoringService_1.MainTestScoringService().score(makeSnapshot([{ id: 10, name: "Dimension", criteria: [{ id: 101, name: "Criterion" }] }]), [
        questionResult(1, [{ id: 101, score: 40 }]),
        questionResult(2, [{ id: 101, score: 80 }]),
    ]);
    node_assert_1.strict.equal(result.criterionScores[0].score, 60);
    node_assert_1.strict.equal(result.globalScore, 60);
    node_assert_1.strict.equal(result.evaluationStatus, MainTestEvaluationStatus_1.MainTestEvaluationStatus.COMPLETED);
});
(0, node_test_1.test)("uses question weights when provided", () => {
    const result = new MainTestScoringService_1.MainTestScoringService().score(makeSnapshot([{ id: 10, name: "Dimension", criteria: [{ id: 101, name: "Criterion" }] }]), [
        questionResult(1, [{ id: 101, score: 40 }], { questionWeight: 1 }),
        questionResult(2, [{ id: 101, score: 80 }], { questionWeight: 3 }),
    ]);
    node_assert_1.strict.equal(result.criterionScores[0].score, 70);
});
(0, node_test_1.test)("uses criteriaWeight to calculate a dimension score", () => {
    const result = new MainTestScoringService_1.MainTestScoringService().score(makeSnapshot([{
            id: 10,
            name: "Dimension",
            criteria: [
                { id: 101, name: "Heavy", weight: 3 },
                { id: 102, name: "Light", weight: 1 },
            ],
        }]), [questionResult(1, [{ id: 101, score: 80 }, { id: 102, score: 20 }])]);
    node_assert_1.strict.equal(result.dimensionScores[0].score, 65);
});
(0, node_test_1.test)("uses dimensionWeight to calculate the global score", () => {
    const result = new MainTestScoringService_1.MainTestScoringService().score(makeSnapshot([
        { id: 10, name: "Heavy", weight: 3, criteria: [{ id: 101, name: "A" }] },
        { id: 20, name: "Light", weight: 1, criteria: [{ id: 201, name: "B" }] },
    ]), [questionResult(1, [{ id: 101, score: 80 }, { id: 201, score: 20 }])]);
    node_assert_1.strict.equal(result.globalScore, 65);
});
(0, node_test_1.test)("excludes missing criteria from denominators and reports them as not assessed", () => {
    const result = new MainTestScoringService_1.MainTestScoringService().score(makeSnapshot([{
            id: 10,
            name: "Dimension",
            criteria: [
                { id: 101, name: "Assessed", weight: 3 },
                { id: 102, name: "Missing", weight: 1 },
            ],
        }]), [questionResult(1, [{ id: 101, score: 72 }])]);
    node_assert_1.strict.equal(result.dimensionScores[0].score, 72);
    node_assert_1.strict.equal(result.criterionScores[1].score, null);
    node_assert_1.strict.equal(result.criterionScores[1].status, "NOT_ASSESSED");
    node_assert_1.strict.equal(result.evaluationStatus, MainTestEvaluationStatus_1.MainTestEvaluationStatus.PARTIAL);
});
(0, node_test_1.test)("marks incomplete questions as partial while retaining their statuses", () => {
    const partialQuestion = questionResult(1, [{ id: 101, score: 60 }], {
        evaluationStatus: MainTestEvaluationStatus_1.MainTestEvaluationStatus.PARTIAL,
    });
    const result = new MainTestScoringService_1.MainTestScoringService().score(makeSnapshot([{ id: 10, name: "Dimension", criteria: [{ id: 101, name: "Criterion" }] }]), [partialQuestion]);
    node_assert_1.strict.equal(result.evaluationStatus, MainTestEvaluationStatus_1.MainTestEvaluationStatus.PARTIAL);
    node_assert_1.strict.equal(result.questionResults[0].evaluationStatus, MainTestEvaluationStatus_1.MainTestEvaluationStatus.PARTIAL);
    node_assert_1.strict.equal(result.globalScore, 60);
});
(0, node_test_1.test)("keeps an explicit zero score as an assessed result", () => {
    const result = new MainTestScoringService_1.MainTestScoringService().score(makeSnapshot([{ id: 10, name: "Dimension", criteria: [{ id: 101, name: "Criterion" }] }]), [questionResult(1, [{ id: 101, score: 0 }])]);
    node_assert_1.strict.equal(result.criterionScores[0].score, 0);
    node_assert_1.strict.equal(result.globalScore, 0);
    node_assert_1.strict.equal(result.criterionScores[0].status, "ASSESSED");
});
(0, node_test_1.test)("returns null scores for empty dimensions without dividing by zero", () => {
    const result = new MainTestScoringService_1.MainTestScoringService().score(makeSnapshot([{ id: 10, name: "Empty" }]), []);
    node_assert_1.strict.equal(result.dimensionScores[0].score, null);
    node_assert_1.strict.equal(result.globalScore, null);
    node_assert_1.strict.equal(result.evaluationStatus, MainTestEvaluationStatus_1.MainTestEvaluationStatus.PARTIAL);
});
(0, node_test_1.test)("rejects negative snapshot weights", () => {
    node_assert_1.strict.throws(() => new MainTestScoringService_1.MainTestScoringService().score(makeSnapshot([{ id: 10, name: "Dimension", weight: -1, criteria: [{ id: 101, name: "Criterion" }] }]), []), MainTestScoringService_1.InvalidMainTestScoringInputError);
});
(0, node_test_1.test)("does not count the same question twice for one criterion", () => {
    const result = new MainTestScoringService_1.MainTestScoringService().score(makeSnapshot([{ id: 10, name: "Dimension", criteria: [{ id: 101, name: "Criterion" }] }]), [
        questionResult(1, [{ id: 101, score: 40 }, { id: 101, score: 100 }]),
        questionResult(2, [{ id: 101, score: 80 }]),
    ]);
    node_assert_1.strict.equal(result.criterionScores[0].score, 60);
});
(0, node_test_1.test)("uses the frozen criteriaWeight independently when a criterion belongs to multiple dimensions", () => {
    const result = new MainTestScoringService_1.MainTestScoringService().score(makeSnapshot([
        { id: 10, name: "First", weight: 1, criteria: [{ id: 101, name: "Shared", weight: 1 }] },
        { id: 20, name: "Second", weight: 1, criteria: [{ id: 101, name: "Shared", weight: 3 }] },
    ]), [questionResult(1, [{ id: 101, score: 60 }])]);
    node_assert_1.strict.equal(result.criterionScores.length, 1);
    node_assert_1.strict.deepEqual(result.dimensionScores.map((dimension) => dimension.score), [60, 60]);
    node_assert_1.strict.deepEqual(result.dimensionScores.map((dimension) => dimension.criterionScores[0].weight), [1, 3]);
});
(0, node_test_1.test)("derives strengths and improvements from criterion feedback", () => {
    const result = new MainTestScoringService_1.MainTestScoringService().score(makeSnapshot([{ id: 10, name: "Dimension", criteria: [{ id: 101, name: "Criterion" }] }]), [questionResult(1, [{ id: 101, score: 85, feedback: "Clear reasoning." }], {
            strengths: ["The response explains its reasoning clearly."],
            improvements: ["Add a concrete example."],
        })]);
    node_assert_1.strict.deepEqual(result.strengths, ["The response explains its reasoning clearly."]);
    node_assert_1.strict.deepEqual(result.improvements, ["Add a concrete example."]);
});
