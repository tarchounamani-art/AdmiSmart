import { strict as assert } from "node:assert";
import { test } from "node:test";
import { CandidateAnswer } from "../../entity/CandidateAnswer";
import {
  createInitialMainTestEvaluation,
  MainTestCriterionEvaluation,
  MainTestEvaluation,
  MainTestQuestionEvaluation,
  Session,
  SessionProgramSnapshot,
} from "../../entity/Session";
import { SessionQuestion } from "../../entity/SessionQuestion";
import { MainTestEvaluationStatus } from "../../enums/MainTestEvaluationStatus";
import { QuestionType } from "../../enums/QuestionType";
import { SessionStatus } from "../../enums/SessionStatus";
import { TestCategory } from "../../enums/TestCategory";
import { HttpError } from "../../utils/HttpError";
import { MainTestEvaluationService, MainTestEvaluationServiceDependencies } from "./MainTestEvaluationService";
import { MediaEvaluationResult } from "./MediaEvaluationService";
import { MainTestScoringService } from "./MainTestScoringService";

function makeSnapshot(criterionIds: number[]): SessionProgramSnapshot {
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

function makeResult(
  sessionQuestionId: number,
  questionType: QuestionType,
  criterionId: number,
  score: number,
  status = MainTestEvaluationStatus.COMPLETED,
): MainTestQuestionEvaluation {
  const criterionEvaluation: MainTestCriterionEvaluation = {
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

function makeQuestion(
  id: number,
  questionType: QuestionType,
  answer: Partial<CandidateAnswer> = {},
): SessionQuestion {
  const candidateAnswer = {
    id: id + 100,
    selectedOptionIds: [],
    textAnswer: "Candidate answer",
    mediaUrl: null,
    mediaType: null,
    mimeType: null,
    mediaDuration: null,
    ...answer,
  } as CandidateAnswer;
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
  } as SessionQuestion;
}

function makeSession(
  evaluation: MainTestEvaluation,
  status = SessionStatus.COMPLETED,
  criterionIds = [101, 102, 103, 104],
): Session {
  return {
    id: 77,
    candidat: { userId: 55 },
    testCategory: TestCategory.MAIN_TEST,
    status,
    programSnapshot: makeSnapshot(criterionIds),
    mainTestEvaluation: evaluation,
  } as Session;
}

function makeEvaluation(
  status = MainTestEvaluationStatus.PENDING,
  mappings: MainTestEvaluation["questionCriteriaMappings"] = [],
  questionResults: MainTestQuestionEvaluation[] = [],
): MainTestEvaluation {
  return {
    ...createInitialMainTestEvaluation(),
    evaluationStatus: status,
    questionCriteriaMappings: mappings,
    questionResults,
  };
}

function mediaResult(score: number): MediaEvaluationResult {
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

function createService(
  session: Session,
  questions: SessionQuestion[],
  overrides: Partial<MainTestEvaluationServiceDependencies> = {},
) {
  const saved: MainTestEvaluation[] = [];
  const dependencies: MainTestEvaluationServiceDependencies = {
    claimSession: async () => ({ session, alreadyEvaluated: false }),
    loadQuestions: async () => questions,
    saveEvaluation: async (_sessionId, evaluation) => { saved.push(structuredClone(evaluation)); },
    qcmEvaluator: { evaluate: (question, answer) => makeResult(question.id, QuestionType.QCM, 101, answer.selectedOptionIds.length ? 90 : 0) },
    textEvaluator: { evaluate: async (question) => makeResult(question.id, QuestionType.QROC, 102, 80) },
    writingEvaluator: { evaluate: async (question) => makeResult(question.id, QuestionType.WRITING, 103, 85) },
    mediaEvaluator: { evaluate: async () => mediaResult(75) },
    scoringService: new MainTestScoringService(),
    ...overrides,
  };
  return { service: new MainTestEvaluationService(dependencies), saved };
}

test("evaluates each question type sequentially and persists the consolidated result", async () => {
  const evaluation = makeEvaluation(MainTestEvaluationStatus.PENDING, [
    { sessionQuestionId: 1, criterionIds: [101] },
    { sessionQuestionId: 2, criterionIds: [102] },
    { sessionQuestionId: 3, criterionIds: [103] },
    { sessionQuestionId: 4, criterionIds: [104] },
  ]);
  const session = makeSession(evaluation);
  const questions = [
    makeQuestion(1, QuestionType.QCM, { selectedOptionIds: [301] }),
    makeQuestion(2, QuestionType.QROC),
    makeQuestion(3, QuestionType.WRITING),
    makeQuestion(4, QuestionType.MEDIA),
  ];
  const calls: string[] = [];
  const { service, saved } = createService(session, questions, {
    qcmEvaluator: { evaluate: (question) => { calls.push("QCM"); return makeResult(question.id, QuestionType.QCM, 101, 90); } },
    textEvaluator: { evaluate: async (question) => { calls.push("QROC"); return makeResult(question.id, QuestionType.QROC, 102, 80); } },
    writingEvaluator: { evaluate: async (question) => { calls.push("WRITING"); return makeResult(question.id, QuestionType.WRITING, 103, 85); } },
    mediaEvaluator: { evaluate: async () => { calls.push("MEDIA"); return mediaResult(75); } },
  });

  const result = await service.evaluate(77, 55);

  assert.deepEqual(calls, ["QCM", "QROC", "WRITING", "MEDIA"]);
  assert.equal(result.evaluationStatus, MainTestEvaluationStatus.COMPLETED);
  assert.equal(result.questionResults.length, 4);
  assert.equal(result.globalScore, 82.5);
  assert.equal(saved.length, 5);
  assert.equal(session.status, SessionStatus.COMPLETED);
});

test("retries incomplete questions but reuses previously completed results", async () => {
  const previousQcm = makeResult(1, QuestionType.QCM, 101, 90);
  const previousFailure = makeResult(2, QuestionType.QROC, 102, 0, MainTestEvaluationStatus.FAILED);
  previousFailure.score = null;
  previousFailure.criterionEvaluations = [];
  const session = makeSession(makeEvaluation(MainTestEvaluationStatus.PARTIAL, [
    { sessionQuestionId: 1, criterionIds: [101] },
    { sessionQuestionId: 2, criterionIds: [102] },
  ], [previousQcm, previousFailure]), SessionStatus.COMPLETED, [101, 102]);
  let qcmCalls = 0;
  let textCalls = 0;
  const { service } = createService(session, [makeQuestion(1, QuestionType.QCM), makeQuestion(2, QuestionType.QROC)], {
    qcmEvaluator: { evaluate: () => { qcmCalls += 1; return previousQcm; } },
    textEvaluator: { evaluate: async (question) => { textCalls += 1; return makeResult(question.id, QuestionType.QROC, 102, 80); } },
  });

  const result = await service.evaluate(77, 55);

  assert.equal(qcmCalls, 0);
  assert.equal(textCalls, 1);
  assert.deepEqual(result.questionResults.map((item) => item.evaluationStatus), [
    MainTestEvaluationStatus.COMPLETED,
    MainTestEvaluationStatus.COMPLETED,
  ]);
});

test("returns an already successful evaluation without re-running evaluators", async () => {
  const completed = makeEvaluation(MainTestEvaluationStatus.COMPLETED);
  const session = makeSession(completed);
  let evaluated = false;
  const { service } = createService(session, [], {
    claimSession: async () => ({ session, alreadyEvaluated: true }),
    qcmEvaluator: { evaluate: () => { evaluated = true; throw new Error("must not run"); } },
  });

  assert.equal(await service.evaluate(77, 55), completed);
  assert.equal(evaluated, false);
});

test("rejects a duplicate request when the evaluation claim is already held", async () => {
  const session = makeSession(makeEvaluation(MainTestEvaluationStatus.PROCESSING));
  const { service } = createService(session, [], {
    claimSession: async () => { throw new HttpError(409, "Evaluation is already in progress"); },
  });

  await assert.rejects(service.evaluate(77, 55), (error: unknown) => (
    error instanceof HttpError && error.status === 409
  ));
});

test("rejects non-completed sessions and candidates who do not own the session", async () => {
  const session = makeSession(makeEvaluation(), SessionStatus.IN_PROGRESS);
  const { service } = createService(session, []);
  await assert.rejects(service.evaluate(77, 55), (error: unknown) => (
    error instanceof HttpError && error.status === 409
  ));

  session.status = SessionStatus.COMPLETED;
  session.candidat.userId = 99;
  await assert.rejects(service.evaluate(77, 55), (error: unknown) => (
    error instanceof HttpError && error.status === 404
  ));
});

test("persists a sanitized per-question failure and continues scoring other results", async () => {
  const session = makeSession(makeEvaluation(MainTestEvaluationStatus.PENDING, [
    { sessionQuestionId: 1, criterionIds: [101] },
    { sessionQuestionId: 2, criterionIds: [102] },
  ]), SessionStatus.COMPLETED, [101, 102]);
  const { service } = createService(session, [makeQuestion(1, QuestionType.QCM), makeQuestion(2, QuestionType.QROC)], {
    textEvaluator: { evaluate: async () => { throw new Error("GEMINI_API_KEY=secret-value"); } },
  });

  const result = await service.evaluate(77, 55);

  assert.equal(result.evaluationStatus, MainTestEvaluationStatus.PARTIAL);
  assert.equal(result.questionResults[1].evaluationStatus, MainTestEvaluationStatus.FAILED);
  assert.match(result.questionResults[1].feedback ?? "", /Please retry/);
  assert.doesNotMatch(result.questionResults[1].feedback ?? "", /secret-value/);
});

test("preserves a partial result when a retry returns a failure", async () => {
  const previousPartial = makeResult(2, QuestionType.QROC, 102, 65, MainTestEvaluationStatus.PARTIAL);
  const session = makeSession(makeEvaluation(MainTestEvaluationStatus.PARTIAL, [
    { sessionQuestionId: 2, criterionIds: [102] },
  ], [previousPartial]), SessionStatus.COMPLETED, [102]);
  const { service } = createService(session, [makeQuestion(2, QuestionType.QROC)], {
    textEvaluator: { evaluate: async () => { throw new Error("temporary failure"); } },
  });

  const result = await service.evaluate(77, 55);

  assert.equal(result.questionResults[0].evaluationStatus, MainTestEvaluationStatus.PARTIAL);
  assert.equal(result.questionResults[0].criterionEvaluations[0].score, 65);
  assert.match(result.questionResults[0].feedback ?? "", /failed/);
});

test("does not assign a zero score when no candidate answer exists", async () => {
  const session = makeSession(makeEvaluation(MainTestEvaluationStatus.PENDING, [
    { sessionQuestionId: 1, criterionIds: [101] },
  ]), SessionStatus.COMPLETED, [101]);
  const question = makeQuestion(1, QuestionType.QCM);
  question.SessionAnswers = [];
  const { service } = createService(session, [question]);

  const result = await service.evaluate(77, 55);

  assert.equal(result.questionResults[0].score, null);
  assert.equal(result.questionResults[0].evaluationStatus, MainTestEvaluationStatus.FAILED);
  assert.equal(result.globalScore, null);
});