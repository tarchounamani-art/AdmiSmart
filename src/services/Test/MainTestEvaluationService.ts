import { AppDataSource } from "../../data-source";
import { CandidateAnswer } from "../../entity/CandidateAnswer";
import {
  createInitialMainTestEvaluation,
  MainTestEvaluation,
  MainTestQuestionEvaluation,
  Session,
} from "../../entity/Session";
import { SessionQuestion } from "../../entity/SessionQuestion";
import { MediaType } from "../../enums/MediaType";
import { MainTestEvaluationStatus as EvaluationStatus } from "../../enums/MainTestEvaluationStatus";
import { QuestionType } from "../../enums/QuestionType";
import { SessionStatus } from "../../enums/SessionStatus";
import { TestCategory } from "../../enums/TestCategory";
import { HttpError } from "../../utils/HttpError";
import { MainTestScoringService, mainTestScoringService } from "./MainTestScoringService";
import { MediaEvaluationResult, MediaEvaluationService, mediaEvaluationService } from "./MediaEvaluationService";
import { QcmEvaluationService, qcmEvaluationService } from "./QcmEvaluationService";
import { TextEvaluationService, textEvaluationService } from "./TextEvaluationService";
import { WritingEvaluationService, writingEvaluationService } from "./WritingEvaluationService";

type SessionClaim = {
  session: Session;
  alreadyEvaluated: boolean;
};

export type MainTestEvaluationServiceDependencies = {
  claimSession: (sessionId: number, candidateUserId: number) => Promise<SessionClaim>;
  loadQuestions: (sessionId: number) => Promise<SessionQuestion[]>;
  saveEvaluation: (sessionId: number, evaluation: MainTestEvaluation) => Promise<void>;
  qcmEvaluator: Pick<QcmEvaluationService, "evaluate">;
  textEvaluator: Pick<TextEvaluationService, "evaluate">;
  writingEvaluator: Pick<WritingEvaluationService, "evaluate">;
  mediaEvaluator: Pick<MediaEvaluationService, "evaluate">;
  scoringService: Pick<MainTestScoringService, "score">;
};

export type MainTestEvaluationApiResponse = {
  sessionId: number;
  evaluationStatus: EvaluationStatus;
  evaluatedAt: string | null;
  globalScore: number | null;
  questionResults: MainTestEvaluationQuestionResponse[];
  criterionScores: MainTestEvaluation["criterionScores"];
  dimensionScores: MainTestEvaluation["dimensionScores"];
  strengths: string[];
  improvements: string[];
  juryStatus: string;
  juryScore: number | null;
  juryComment: string | null;
};

export type MainTestEvaluationQuestionResponse = MainTestQuestionEvaluation & {
  questionOrder: number | null;
  questionStatement: string | null;
  candidateAnswer: string | null;
  referenceAnswer: string | null;
  transcription: string | null;
  mediaType: MediaType | null;
  mediaDuration: number | null;
};

export type JuryEvaluationRequest = {
  action: "VALIDATE" | "EVALUATE";
  score?: number;
  comment?: string;
};

function validateSessionId(sessionId: number): void {
  if (!Number.isInteger(sessionId) || sessionId <= 0) throw new HttpError(400, "Invalid session id");
}

function toApiResponse(
  session: Session,
  evaluation: MainTestEvaluation,
  sessionQuestions: SessionQuestion[],
): MainTestEvaluationApiResponse {
  const questionDetails = new Map(sessionQuestions.map((sessionQuestion) => {
    const answer = [...(sessionQuestion.SessionAnswers ?? [])].sort((left, right) => right.id - left.id)[0];
    const selectedOptionIds = new Set(answer?.selectedOptionIds ?? []);
    const candidateAnswer = sessionQuestion.question.questionType === QuestionType.QCM
      ? (sessionQuestion.question.options ?? [])
        .filter((option) => selectedOptionIds.has(option.id))
        .map((option) => option.text)
        .join(" · ") || null
      : sessionQuestion.question.questionType === QuestionType.MEDIA
        ? null
        : answer?.textAnswer ?? null;
    const referenceAnswer = sessionQuestion.question.questionType === QuestionType.QCM
      ? (sessionQuestion.question.options ?? [])
        .filter((option) => option.isCorrect)
        .map((option) => option.text)
        .join(" · ") || null
      : sessionQuestion.question.questionType === QuestionType.QROC
        || sessionQuestion.question.questionType === QuestionType.WRITING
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
    }] as const;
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

export function validateJuryRequest(value: unknown): JuryEvaluationRequest {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new HttpError(400, "A jury action body is required");
  }
  const body = value as Record<string, unknown>;
  if (Object.keys(body).some((key) => !["action", "score", "comment"].includes(key))) {
    throw new HttpError(400, "The jury action body contains unsupported fields");
  }
  if (body.action !== "VALIDATE" && body.action !== "EVALUATE") {
    throw new HttpError(400, "Jury action must be VALIDATE or EVALUATE");
  }
  if (body.action === "EVALUATE" && (
    typeof body.score !== "number" || !Number.isFinite(body.score) || body.score < 0 || body.score > 100
  )) {
    throw new HttpError(400, "Jury score must be a number between 0 and 100");
  }
  if (body.action === "VALIDATE" && body.score !== undefined) {
    throw new HttpError(400, "A score is only accepted for the EVALUATE action");
  }
  if (body.comment !== undefined && (typeof body.comment !== "string" || body.comment.length > 2000)) {
    throw new HttpError(400, "Jury comment must be a string of at most 2000 characters");
  }

  return {
    action: body.action,
    ...(body.score === undefined ? {} : { score: body.score as number }),
    ...(body.comment === undefined ? {} : { comment: (body.comment as string).trim() }),
  };
}

function safeErrorMessage(error: unknown): string {
  if (error instanceof HttpError && [422, 502, 503].includes(error.status)) return error.message;
  return "The question could not be evaluated. Please retry.";
}

function failedQuestionResult(
  sessionQuestion: SessionQuestion,
  answer: CandidateAnswer | undefined,
  message: string,
): MainTestQuestionEvaluation {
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
    evaluationStatus: EvaluationStatus.FAILED,
  };
}

function retainPartialResult(
  previous: MainTestQuestionEvaluation,
  failureMessage: string,
): MainTestQuestionEvaluation {
  return {
    ...previous,
    feedback: `${previous.feedback ?? ""}${previous.feedback ? "\n" : ""}${failureMessage}`,
  };
}

function toMediaQuestionResult(
  sessionQuestion: SessionQuestion,
  answer: CandidateAnswer | undefined,
  result: MediaEvaluationResult,
  session: Session,
): MainTestQuestionEvaluation {
  const criteria = new Map(
    (session.programSnapshot?.programDimensions ?? []).flatMap((dimension) => dimension.criteria)
      .map((criterion) => [criterion.criterionId, criterion] as const),
  );
  const failed = result.evaluationStatus === "FAILED";
  return {
    sessionQuestionId: sessionQuestion.id,
    candidateAnswerId: answer?.id ?? null,
    questionType: QuestionType.MEDIA,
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
      ? EvaluationStatus.FAILED
      : result.evaluationStatus === "PARTIAL"
        ? EvaluationStatus.PARTIAL
        : EvaluationStatus.COMPLETED,
  };
}

export class MainTestEvaluationService {
  private readonly dependencies: MainTestEvaluationServiceDependencies;

  constructor(dependencies?: Partial<MainTestEvaluationServiceDependencies>) {
    this.dependencies = {
      claimSession: dependencies?.claimSession ?? this.claimSession,
      loadQuestions: dependencies?.loadQuestions ?? this.loadQuestions,
      saveEvaluation: dependencies?.saveEvaluation ?? this.saveEvaluation,
      qcmEvaluator: dependencies?.qcmEvaluator ?? qcmEvaluationService,
      textEvaluator: dependencies?.textEvaluator ?? textEvaluationService,
      writingEvaluator: dependencies?.writingEvaluator ?? writingEvaluationService,
      mediaEvaluator: dependencies?.mediaEvaluator ?? mediaEvaluationService,
      scoringService: dependencies?.scoringService ?? mainTestScoringService,
    };
  }

  async evaluate(sessionId: number, candidateUserId: number): Promise<MainTestEvaluation> {
    validateSessionId(sessionId);
    if (!Number.isInteger(candidateUserId) || candidateUserId <= 0) throw new HttpError(401, "Unauthorized");

    const claim = await this.dependencies.claimSession(sessionId, candidateUserId);
    const session = claim.session;
    if (session.testCategory !== TestCategory.MAIN_TEST) {
      throw new HttpError(400, "Evaluation is only available for MAIN_TEST sessions");
    }
    if (session.candidat?.userId !== candidateUserId) throw new HttpError(404, "Session not found");
    if (session.status !== SessionStatus.COMPLETED) {
      throw new HttpError(409, "Only completed sessions can be evaluated");
    }
    if (claim.alreadyEvaluated) {
      return session.mainTestEvaluation ?? createInitialMainTestEvaluation();
    }

    let evaluation = session.mainTestEvaluation ?? createInitialMainTestEvaluation();
    const questionResultById = new Map(
      evaluation.questionResults.map((result) => [result.sessionQuestionId, result]),
    );

    try {
      if (!session.programSnapshot) {
        evaluation = {
          ...evaluation,
          evaluationStatus: EvaluationStatus.FAILED,
          evaluatedAt: new Date().toISOString(),
        };
        await this.dependencies.saveEvaluation(session.id, evaluation);
        throw new HttpError(409, "The session program snapshot is unavailable");
      }

      const sessionQuestions = await this.dependencies.loadQuestions(session.id);
      console.info("MAIN_TEST evaluation started", { sessionId: session.id, questionCount: sessionQuestions.length });

      for (const sessionQuestion of sessionQuestions) {
        const previousResult = questionResultById.get(sessionQuestion.id);
        if (
          previousResult?.evaluationStatus === EvaluationStatus.COMPLETED
          && previousResult.questionType === sessionQuestion.question.questionType
        ) {
          continue;
        }

        const answer = [...(sessionQuestion.SessionAnswers ?? [])]
          .sort((left, right) => right.id - left.id)[0];
        let questionResult: MainTestQuestionEvaluation;
        if (!answer) {
          const failureMessage = `Question ${sessionQuestion.order} has no submitted answer.`;
          questionResult = previousResult?.evaluationStatus === EvaluationStatus.PARTIAL
            ? retainPartialResult(previousResult, failureMessage)
            : failedQuestionResult(sessionQuestion, undefined, failureMessage);
        } else {
          try {
            questionResult = await this.evaluateQuestion(session, sessionQuestion, answer);
          } catch (error: unknown) {
            const failureMessage = `Question ${sessionQuestion.order} failed: ${safeErrorMessage(error)}`;
            console.error("MAIN_TEST question evaluation failed", {
              sessionId: session.id,
              sessionQuestionId: sessionQuestion.id,
              errorName: error instanceof Error ? error.name : "UnknownError",
            });
            if (previousResult?.evaluationStatus === EvaluationStatus.PARTIAL) {
              questionResult = retainPartialResult(previousResult, failureMessage);
            } else {
              questionResult = failedQuestionResult(sessionQuestion, answer, failureMessage);
            }
          }
          if (
            questionResult.evaluationStatus === EvaluationStatus.FAILED
            && previousResult?.evaluationStatus === EvaluationStatus.PARTIAL
          ) {
            questionResult = retainPartialResult(previousResult, questionResult.feedback ?? "The retry failed.");
          }
        }

        questionResultById.set(sessionQuestion.id, questionResult);
        evaluation = {
          ...evaluation,
          evaluationStatus: EvaluationStatus.PROCESSING,
          questionResults: sessionQuestions
            .map((item) => questionResultById.get(item.id))
            .filter((item): item is MainTestQuestionEvaluation => item !== undefined),
        };
        await this.dependencies.saveEvaluation(session.id, evaluation);
      }

      const questionResults = sessionQuestions.map((item) => questionResultById.get(item.id)).filter(
        (item): item is MainTestQuestionEvaluation => item !== undefined,
      );
      const scoring = this.dependencies.scoringService.score(
        session.programSnapshot,
        questionResults,
        evaluation.questionCriteriaMappings,
      );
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
    } catch (error: unknown) {
      if (error instanceof HttpError && error.status === 409 && !session.programSnapshot) throw error;

      console.error("MAIN_TEST evaluation could not be completed", {
        sessionId: session.id,
        errorName: error instanceof Error ? error.name : "UnknownError",
      });
      evaluation = {
        ...evaluation,
        evaluationStatus: questionResultById.size > 0 ? EvaluationStatus.PARTIAL : EvaluationStatus.FAILED,
        questionResults: [...questionResultById.values()],
        evaluatedAt: new Date().toISOString(),
      };
      await this.dependencies.saveEvaluation(session.id, evaluation).catch((saveError: unknown) => {
        console.error("MAIN_TEST evaluation failure status could not be persisted", {
          sessionId: session.id,
          errorName: saveError instanceof Error ? saveError.name : "UnknownError",
        });
      });
      throw new HttpError(500, "MAIN_TEST evaluation could not be completed. Please retry.");
    }
  }

  retry(sessionId: number, candidateUserId: number): Promise<MainTestEvaluation> {
    return this.evaluate(sessionId, candidateUserId);
  }

  async getEvaluation(
    sessionId: number,
    userId: number,
    role: string,
  ): Promise<MainTestEvaluationApiResponse> {
    validateSessionId(sessionId);
    if (!Number.isInteger(userId) || userId <= 0) throw new HttpError(401, "Unauthorized");
    if (!["CANDIDAT", "JURY", "ADMIN"].includes(role)) throw new HttpError(403, "Access denied");

    const repository = AppDataSource.getRepository(Session);
    const session = await repository.findOne({
      where: role === "CANDIDAT" ? { id: sessionId, candidat: { userId } } : { id: sessionId },
      ...(role === "CANDIDAT" ? { relations: ["candidat"] } : {}),
    });
    if (!session || (role === "CANDIDAT" && session.candidat?.userId !== userId)) {
      throw new HttpError(404, "Session not found");
    }
    if (session.testCategory !== TestCategory.MAIN_TEST) throw new HttpError(404, "Session not found");
    if (session.status !== SessionStatus.COMPLETED) throw new HttpError(409, "Session is not completed");

    const evaluation = session.mainTestEvaluation ?? createInitialMainTestEvaluation();
    const sessionQuestions = await AppDataSource.getRepository(SessionQuestion).find({
      where: { sessionId },
      relations: ["question", "question.options", "SessionAnswers"],
      order: { order: "ASC" },
    });
    return toApiResponse(session, evaluation, sessionQuestions);
  }

  async submitJuryEvaluation(
    sessionId: number,
    userId: number,
    role: string,
    requestBody: unknown,
  ): Promise<MainTestEvaluationApiResponse> {
    validateSessionId(sessionId);
    if (!Number.isInteger(userId) || userId <= 0) throw new HttpError(401, "Unauthorized");
    if (role !== "JURY" && role !== "ADMIN") throw new HttpError(403, "Access denied");
    const request = validateJuryRequest(requestBody);

    const result = await AppDataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Session);
      const session = await repository.findOne({
        where: { id: sessionId },
        lock: { mode: "pessimistic_write" },
      });
      if (!session || session.testCategory !== TestCategory.MAIN_TEST) {
        throw new HttpError(404, "Session not found");
      }
      if (session.status !== SessionStatus.COMPLETED) throw new HttpError(409, "Session is not completed");

      const current = session.mainTestEvaluation;
      if (!current || current.evaluationStatus === EvaluationStatus.PENDING) {
        throw new HttpError(404, "Evaluation is not available");
      }
      if (current.evaluationStatus === EvaluationStatus.PROCESSING) {
        throw new HttpError(409, "Evaluation is currently processing");
      }
      if (
        request.action === "VALIDATE"
        && current.evaluationStatus !== EvaluationStatus.COMPLETED
        && current.evaluationStatus !== EvaluationStatus.PARTIAL
      ) {
        throw new HttpError(409, "Only a completed or partial evaluation can be validated");
      }

      const updated: MainTestEvaluation = {
        ...current,
        juryStatus: request.action === "VALIDATE" ? "VALIDATED" : "EVALUATED",
        juryComment: request.action === "EVALUATE"
          ? request.comment || null
          : request.comment ?? current.juryComment,
        juryScore: request.action === "EVALUATE" ? request.score! : current.juryScore,
      };
      await repository.update(session.id, { mainTestEvaluation: updated });
      return { session, evaluation: updated };
    });

    const sessionQuestions = await AppDataSource.getRepository(SessionQuestion).find({
      where: { sessionId },
      relations: ["question", "question.options", "SessionAnswers"],
      order: { order: "ASC" },
    });
    return toApiResponse(result.session, result.evaluation, sessionQuestions);
  }

  private async evaluateQuestion(
    session: Session,
    sessionQuestion: SessionQuestion,
    answer: CandidateAnswer,
  ): Promise<MainTestQuestionEvaluation> {
    const snapshot = session.programSnapshot!;
    const mapping = session.mainTestEvaluation?.questionCriteriaMappings?.find(
      (item) => item.sessionQuestionId === sessionQuestion.id,
    );
    const criterionIds = [...new Set(mapping?.criterionIds ?? [])];
    let result: MainTestQuestionEvaluation;

    switch (sessionQuestion.question.questionType) {
      case QuestionType.QCM:
        result = this.dependencies.qcmEvaluator.evaluate(sessionQuestion, answer, snapshot, criterionIds);
        break;
      case QuestionType.QROC:
        if (!answer.textAnswer?.trim()) throw new HttpError(422, "The text answer is empty");
        result = await this.dependencies.textEvaluator.evaluate(
          sessionQuestion,
          answer,
          session.language,
          snapshot,
          criterionIds,
        );
        break;
      case QuestionType.WRITING:
        if (!answer.textAnswer?.trim()) throw new HttpError(422, "The writing answer is empty");
        result = await this.dependencies.writingEvaluator.evaluate(
          sessionQuestion,
          answer,
          session.language,
          snapshot,
          criterionIds,
        );
        break;
      case QuestionType.MEDIA:
        result = toMediaQuestionResult(
          sessionQuestion,
          answer,
          await this.dependencies.mediaEvaluator.evaluate(session.id, sessionQuestion.id, session.candidat.userId),
          session,
        );
        break;
      default:
        throw new HttpError(422, "This question type is not supported for MAIN_TEST evaluation");
    }

    if (result.sessionQuestionId !== sessionQuestion.id || result.questionType !== sessionQuestion.question.questionType) {
      throw new HttpError(502, "The question evaluator returned a mismatched result");
    }
    return result;
  }

  private readonly claimSession = async (sessionId: number, candidateUserId: number): Promise<SessionClaim> => {
    return AppDataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Session);
      const session = await repository.findOne({
        where: { id: sessionId },
        lock: { mode: "pessimistic_write" },
      });
      if (!session) throw new HttpError(404, "Session not found");
      const ownedSession = await repository.findOne({
        where: { id: sessionId, candidat: { userId: candidateUserId } },
        relations: ["candidat"],
      });
      if (!ownedSession) throw new HttpError(404, "Session not found");
      session.candidat = ownedSession.candidat;
      if (session.testCategory !== TestCategory.MAIN_TEST) {
        throw new HttpError(400, "Evaluation is only available for MAIN_TEST sessions");
      }
      if (session.status !== SessionStatus.COMPLETED) {
        throw new HttpError(409, "Only completed sessions can be evaluated");
      }

      const evaluation = session.mainTestEvaluation ?? createInitialMainTestEvaluation();
      if (evaluation.evaluationStatus === EvaluationStatus.COMPLETED) {
        session.mainTestEvaluation = evaluation;
        return { session, alreadyEvaluated: true };
      }
      if (evaluation.evaluationStatus === EvaluationStatus.PROCESSING) {
        throw new HttpError(409, "Evaluation is already in progress");
      }

      session.mainTestEvaluation = { ...evaluation, evaluationStatus: EvaluationStatus.PROCESSING };
      await repository.update(session.id, { mainTestEvaluation: session.mainTestEvaluation });
      return { session, alreadyEvaluated: false };
    });
  };

  private readonly loadQuestions = async (sessionId: number): Promise<SessionQuestion[]> => {
    return AppDataSource.getRepository(SessionQuestion).find({
      where: { sessionId },
      relations: ["question", "question.options", "SessionAnswers"],
      order: { order: "ASC" },
    });
  };

  private readonly saveEvaluation = async (sessionId: number, evaluation: MainTestEvaluation): Promise<void> => {
    const result = await AppDataSource.getRepository(Session).update(sessionId, { mainTestEvaluation: evaluation });
    if (!result.affected) throw new Error("Session evaluation record was not found");
  };
}

export const mainTestEvaluationService = new MainTestEvaluationService();