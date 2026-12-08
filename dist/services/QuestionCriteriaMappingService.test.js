"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const node_assert_1 = require("node:assert");
const node_test_1 = require("node:test");
const QuestionType_1 = require("../enums/QuestionType");
const QuestionCriteriaMappingService_1 = require("./QuestionCriteriaMappingService");
function makeSnapshot(criteria) {
    return {
        id: 7,
        name: "Snapshot program",
        description: null,
        createdAt: null,
        updatedAt: null,
        programDimensions: [{
                programId: 7,
                dimensionId: 3,
                dimensionWeight: 1,
                dimensionName: "Technical skills",
                dimensionDescription: null,
                dimension: {
                    id: 3,
                    name: "Technical skills",
                    description: null,
                    isActive: true,
                    createdAt: null,
                    updatedAt: null,
                },
                criteria: criteria.map((criterion, index) => ({
                    programId: 7,
                    dimensionId: 3,
                    criterionId: criterion.id,
                    criteriaWeight: 1,
                    order: index,
                    isActive: true,
                    criterion: {
                        id: criterion.id,
                        name: criterion.name,
                        description: criterion.description ?? null,
                        isActive: true,
                    },
                })),
            }],
    };
}
const oneQuestion = {
    statement: "Explain database normalization in a relational model.",
    questionType: QuestionType_1.QuestionType.WRITING,
    instructions: "Use a concise example.",
    expectedAnswer: "Describe normal forms and reduce data duplication.",
};
(0, node_test_1.test)("maps a question to one exact criterion", async () => {
    const service = new QuestionCriteriaMappingService_1.QuestionCriteriaMappingService(async () => {
        throw new Error("AI should not be needed for an exact match");
    });
    const result = await service.mapQuestions([oneQuestion], makeSnapshot([{ id: 101, name: "Database normalization" }]));
    node_assert_1.strict.deepEqual(result, [[101]]);
});
(0, node_test_1.test)("maps a question to multiple exact criteria", async () => {
    const service = new QuestionCriteriaMappingService_1.QuestionCriteriaMappingService(async () => {
        throw new Error("AI should not be needed for exact matches");
    });
    const result = await service.mapQuestions([{
            statement: "Explain API design and application security controls.",
            questionType: QuestionType_1.QuestionType.WRITING,
        }], makeSnapshot([
        { id: 201, name: "API design" },
        { id: 202, name: "Application security" },
    ]));
    node_assert_1.strict.deepEqual(result, [[201, 202]]);
});
(0, node_test_1.test)("rejects criterion IDs outside the frozen snapshot", async () => {
    const service = new QuestionCriteriaMappingService_1.QuestionCriteriaMappingService(async (questions) => [
        { questionIndex: questions[0].questionIndex, criterionIds: [999] },
    ]);
    await node_assert_1.strict.rejects(service.mapQuestions([{ statement: "Discuss a cloud migration strategy.", questionType: QuestionType_1.QuestionType.QROC }], makeSnapshot([{ id: 301, name: "Database normalization" }])), QuestionCriteriaMappingService_1.InvalidQuestionCriteriaMappingError);
});
(0, node_test_1.test)("allows questions with no relevant criteria", async () => {
    const service = new QuestionCriteriaMappingService_1.QuestionCriteriaMappingService(async (questions) => [
        { questionIndex: questions[0].questionIndex, criterionIds: [] },
    ]);
    const result = await service.mapQuestions([{ statement: "Write a poem about winter.", questionType: QuestionType_1.QuestionType.WRITING }], makeSnapshot([{ id: 401, name: "Database normalization" }]));
    node_assert_1.strict.deepEqual(result, [[]]);
});
(0, node_test_1.test)("uses the IDs from each session snapshot", async () => {
    const service = new QuestionCriteriaMappingService_1.QuestionCriteriaMappingService(async () => {
        throw new Error("AI should not be needed for an exact match");
    });
    const first = await service.mapQuestions([oneQuestion], makeSnapshot([{ id: 501, name: "Database normalization" }]));
    const second = await service.mapQuestions([oneQuestion], makeSnapshot([{ id: 601, name: "Database normalization" }]));
    node_assert_1.strict.deepEqual(first, [[501]]);
    node_assert_1.strict.deepEqual(second, [[601]]);
});
