"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const node_assert_1 = require("node:assert");
const node_test_1 = require("node:test");
const Session_1 = require("../../entity/Session");
const MainTestEvaluationStatus_1 = require("../../enums/MainTestEvaluationStatus");
const QuestionType_1 = require("../../enums/QuestionType");
const SessionStatus_1 = require("../../enums/SessionStatus");
const TestCategory_1 = require("../../enums/TestCategory");
const HttpError_1 = require("../../utils/HttpError");
const MainTestEvaluationService_1 = require("./MainTestEvaluationService");
const MainTestScoringService_1 = require("./MainTestScoringService");
function makeSnapshot(criterionIds) {
    return {
        id: 8,
        name: "Frozen program",
        description: null,
        createdAt: null,
        updatedAt: null,
        programDimensions: [{
                programId: 8,
                dimensionId: 4,
                dimensionWeight: 1,
                dimensionName: "Skills",
                dimensionDescription: null,
                dimension: {
                    id: 4,
                    name: "Skills",
                    description: null,
                    isActive: true,
                    createdAt: null,
                    updatedAt: null,
                },
                criteria: criterionIds.map((criterionId) => ({
                    programId: 8,
                    dimensionId: 4,
                    criterionId,
                    criteriaWeight: 1,
                    order: criterionId,
                    isActive: true,
                    criterion: {
                        id: criterionId,
                        name: `Criterion ${criterionId}`,
                        description: null,
                        isActive: true,
                    },
                })),
            }],
    };
}
function makeResult(sessionQuestionId, questionType, criterionId, score, status = MainTestEvaluationStatus_1.MainTestEvaluationStatus.COMPLETED) {
    const criterionEvaluation = {
        criterionId,
        criterionName: `Criterion ${criterionId}`,
        score,
        weight: 1,
        status: "ASSESSED",
        feedback: "Evaluation feedback",
    };
    return {
        sessionQuestionId,
        candidateAnswerId: sessionQuestionId + 100,
        questionType,
        score,
        feedback: "Question feedback",
        evidence: [],
        criterionEvaluations: [criterionEvaluation],
        strengths: ["A demonstrated strength."],
        improvements: [],
        evaluationStatus: status,
    };
}
function makeQuestion(id, questionType, answer = {}) {
    const candidateAnswer = {
        id: id + 100,
        selectedOptionIds: [],
        textAnswer: "Candidate answer",
        mediaUrl: null,
        mediaType: null,
        mimeType: null,
        mediaDuration: null,
        ...answer,
    };
    return {
        id,
        sessionId: 77,
        order: id,
        question: {
            id: id + 200,
            text: `Question ${id}`,
            questionType,
            expectation: "Evaluation guidance",
            options: [
                { id: id + 300, text: "Correct", isCorrect: true },
                { id: id + 301, text: "Incorrect", isCorrect: false },
            ],
        },
        SessionAnswers: [candidateAnswer],
    };
}
function makeSession(evaluation, status = SessionStatus_1.SessionStatus.COMPLETED, criterionIds = [101, 102, 103, 104]) {
    return {
        id: 77,
        candidat: { userId: 55 },
        testCategory: TestCategory_1.TestCategory.MAIN_TEST,
        status,
        programSnapshot: makeSnapshot(criterionIds),
        mainTestEvaluation: evaluation,
    };
}
function makeEvaluation(status = MainTestEvaluationStatus_1.MainTestEvaluationStatus.PENDING, mappings = [], questionResults = []) {
    return {
        ...(0, Session_1.createInitialMainTestEvaluation)(),
        evaluationStatus: status,
        questionCriteriaMappings: mappings,
        questionResults,
    };
}
function mediaResult(score) {
    const detail = { score, feedback: "Media feedback", evidence: [] };
    return {
        evaluationStatus: "COMPLETED",
        score,
        feedback: "Media response feedback",
        transcription: "Spoken response",
        contentAnalysis: detail,
        criterionEvaluations: [{ criterionId: 104, score, feedback: "Media criterion feedback", evidence: [] }],
        pronunciationAnalysis: detail,
        fluencyAnalysis: detail,
        vocabularyAnalysis: detail,
        clarityAnalysis: detail,
        presentationAnalysis: detail,
        strengths: ["Clear delivery."],
        improvements: [],
        evidence: [],
    };
}
function createService(session, questions, overrides = {}) {
    const saved = [];
    const dependencies = {
        claimSession: async () => ({ session, alreadyEvaluated: false }),
        loadQuestions: async () => questions,
        saveEvaluation: async (_sessionId, evaluation) => { saved.push(structuredClone(evaluation)); },
        qcmEvaluator: { evaluate: (question, answer) => makeResult(question.id, QuestionType_1.QuestionType.QCM, 101, answer.selectedOptionIds.length ? 90 : 0) },
        textEvaluator: { evaluate: async (question) => makeResult(question.id, QuestionType_1.QuestionType.QROC, 102, 80) },
        writingEvaluator: { evaluate: async (question) => makeResult(question.id, QuestionType_1.QuestionType.WRITING, 103, 85) },
        mediaEvaluator: { evaluate: async () => mediaResult(75) },
        scoringService: new MainTestScoringService_1.MainTestScoringService(),
        ...overrides,
    };
    return { service: new MainTestEvaluationService_1.MainTestEvaluationService(dependencies), saved };
}
(0, node_test_1.test)("evaluates each question type sequentially and persists the consolidated result", async () => {
    const evaluation = makeEvaluation(MainTestEvaluationStatus_1.MainTestEvaluationStatus.PENDING, [
        { sessionQuestionId: 1, criterionIds: [101] },
        { sessionQuestionId: 2, criterionIds: [102] },
        { sessionQuestionId: 3, criterionIds: [103] },
        { sessionQuestionId: 4, criterionIds: [104] },
    ]);
    const session = makeSession(evaluation);
    const questions = [
        makeQuestion(1, QuestionType_1.QuestionType.QCM, { selectedOptionIds: [301] }),
        makeQuestion(2, QuestionType_1.QuestionType.QROC),
        makeQuestion(3, QuestionType_1.QuestionType.WRITING),
        makeQuestion(4, QuestionType_1.QuestionType.MEDIA),
    ];
    const calls = [];
    const { service, saved } = createService(session, questions, {
        qcmEvaluator: { evaluate: (question) => { calls.push("QCM"); return makeResult(question.id, QuestionType_1.QuestionType.QCM, 101, 90); } },
        textEvaluator: { evaluate: async (question) => { calls.push("QROC"); return makeResult(question.id, QuestionType_1.QuestionType.QROC, 102, 80); } },
        writingEvaluator: { evaluate: async (question) => { calls.push("WRITING"); return makeResult(question.id, QuestionType_1.QuestionType.WRITING, 103, 85); } },
        mediaEvaluator: { evaluate: async () => { calls.push("MEDIA"); return mediaResult(75); } },
    });
    const result = await service.evaluate(77, 55);
    node_assert_1.strict.deepEqual(calls, ["QCM", "QROC", "WRITING", "MEDIA"]);
    node_assert_1.strict.equal(result.evaluationStatus, MainTestEvaluationStatus_1.MainTestEvaluationStatus.COMPLETED);
    node_assert_1.strict.equal(result.questionResults.length, 4);
    node_assert_1.strict.equal(result.globalScore, 82.5);
    node_assert_1.strict.equal(saved.length, 5);
    node_assert_1.strict.equal(session.status, SessionStatus_1.SessionStatus.COMPLETED);
});
(0, node_test_1.test)("retries incomplete questions but reuses previously completed results", async () => {
    const previousQcm = makeResult(1, QuestionType_1.QuestionType.QCM, 101, 90);
    const previousFailure = makeResult(2, QuestionType_1.QuestionType.QROC, 102, 0, MainTestEvaluationStatus_1.MainTestEvaluationStatus.FAILED);
    previousFailure.score = null;
    previousFailure.criterionEvaluations = [];
    const session = makeSession(makeEvaluation(MainTestEvaluationStatus_1.MainTestEvaluationStatus.PARTIAL, [
        { sessionQuestionId: 1, criterionIds: [101] },
        { sessionQuestionId: 2, criterionIds: [102] },
    ], [previousQcm, previousFailure]), SessionStatus_1.SessionStatus.COMPLETED, [101, 102]);
    let qcmCalls = 0;
    let textCalls = 0;
    const { service } = createService(session, [makeQuestion(1, QuestionType_1.QuestionType.QCM), makeQuestion(2, QuestionType_1.QuestionType.QROC)], {
        qcmEvaluator: { evaluate: () => { qcmCalls += 1; return previousQcm; } },
        textEvaluator: { evaluate: async (question) => { textCalls += 1; return makeResult(question.id, QuestionType_1.QuestionType.QROC, 102, 80); } },
    });
    const result = await service.evaluate(77, 55);
    node_assert_1.strict.equal(qcmCalls, 0);
    node_assert_1.strict.equal(textCalls, 1);
    node_assert_1.strict.deepEqual(result.questionResults.map((item) => item.evaluationStatus), [
        MainTestEvaluationStatus_1.MainTestEvaluationStatus.COMPLETED,
        MainTestEvaluationStatus_1.MainTestEvaluationStatus.COMPLETED,
    ]);
});
(0, node_test_1.test)("returns an already successful evaluation without re-running evaluators", async () => {
    const completed = makeEvaluation(MainTestEvaluationStatus_1.MainTestEvaluationStatus.COMPLETED);
    const session = makeSession(completed);
    let evaluated = false;
    const { service } = createService(session, [], {
        claimSession: async () => ({ session, alreadyEvaluated: true }),
        qcmEvaluator: { evaluate: () => { evaluated = true; throw new Error("must not run"); } },
    });
    node_assert_1.strict.equal(await service.evaluate(77, 55), completed);
    node_assert_1.strict.equal(evaluated, false);
});
(0, node_test_1.test)("rejects a duplicate request when the evaluation claim is already held", async () => {
    const session = makeSession(makeEvaluation(MainTestEvaluationStatus_1.MainTestEvaluationStatus.PROCESSING));
    const { service } = createService(session, [], {
        claimSession: async () => { throw new HttpError_1.HttpError(409, "Evaluation is already in progress"); },
    });
    await node_assert_1.strict.rejects(service.evaluate(77, 55), (error) => (error instanceof HttpError_1.HttpError && error.status === 409));
});
(0, node_test_1.test)("rejects non-completed sessions and candidates who do not own the session", async () => {
    const session = makeSession(makeEvaluation(), SessionStatus_1.SessionStatus.IN_PROGRESS);
    const { service } = createService(session, []);
    await node_assert_1.strict.rejects(service.evaluate(77, 55), (error) => (error instanceof HttpError_1.HttpError && error.status === 409));
    session.status = SessionStatus_1.SessionStatus.COMPLETED;
    session.candidat.userId = 99;
    await node_assert_1.strict.rejects(service.evaluate(77, 55), (error) => (error instanceof HttpError_1.HttpError && error.status === 404));
});
(0, node_test_1.test)("persists a sanitized per-question failure and continues scoring other results", async () => {
    const session = makeSession(makeEvaluation(MainTestEvaluationStatus_1.MainTestEvaluationStatus.PENDING, [
        { sessionQuestionId: 1, criterionIds: [101] },
        { sessionQuestionId: 2, criterionIds: [102] },
    ]), SessionStatus_1.SessionStatus.COMPLETED, [101, 102]);
    const { service } = createService(session, [makeQuestion(1, QuestionType_1.QuestionType.QCM), makeQuestion(2, QuestionType_1.QuestionType.QROC)], {
        textEvaluator: { evaluate: async () => { throw new Error("GEMINI_API_KEY=secret-value"); } },
    });
    const result = await service.evaluate(77, 55);
    node_assert_1.strict.equal(result.evaluationStatus, MainTestEvaluationStatus_1.MainTestEvaluationStatus.PARTIAL);
    node_assert_1.strict.equal(result.questionResults[1].evaluationStatus, MainTestEvaluationStatus_1.MainTestEvaluationStatus.FAILED);
    node_assert_1.strict.match(result.questionResults[1].feedback ?? "", /Please retry/);
    node_assert_1.strict.doesNotMatch(result.questionResults[1].feedback ?? "", /secret-value/);
});
(0, node_test_1.test)("preserves a partial result when a retry returns a failure", async () => {
    const previousPartial = makeResult(2, QuestionType_1.QuestionType.QROC, 102, 65, MainTestEvaluationStatus_1.MainTestEvaluationStatus.PARTIAL);
    const session = makeSession(makeEvaluation(MainTestEvaluationStatus_1.MainTestEvaluationStatus.PARTIAL, [
        { sessionQuestionId: 2, criterionIds: [102] },
    ], [previousPartial]), SessionStatus_1.SessionStatus.COMPLETED, [102]);
    const { service } = createService(session, [makeQuestion(2, QuestionType_1.QuestionType.QROC)], {
        textEvaluator: { evaluate: async () => { throw new Error("temporary failure"); } },
    });
    const result = await service.evaluate(77, 55);
    node_assert_1.strict.equal(result.questionResults[0].evaluationStatus, MainTestEvaluationStatus_1.MainTestEvaluationStatus.PARTIAL);
    node_assert_1.strict.equal(result.questionResults[0].criterionEvaluations[0].score, 65);
    node_assert_1.strict.match(result.questionResults[0].feedback ?? "", /failed/);
});
(0, node_test_1.test)("does not assign a zero score when no candidate answer exists", async () => {
    const session = makeSession(makeEvaluation(MainTestEvaluationStatus_1.MainTestEvaluationStatus.PENDING, [
        { sessionQuestionId: 1, criterionIds: [101] },
    ]), SessionStatus_1.SessionStatus.COMPLETED, [101]);
    const question = makeQuestion(1, QuestionType_1.QuestionType.QCM);
    question.SessionAnswers = [];
    const { service } = createService(session, [question]);
    const result = await service.evaluate(77, 55);
    node_assert_1.strict.equal(result.questionResults[0].score, null);
    node_assert_1.strict.equal(result.questionResults[0].evaluationStatus, MainTestEvaluationStatus_1.MainTestEvaluationStatus.FAILED);
    node_assert_1.strict.equal(result.globalScore, null);
});
