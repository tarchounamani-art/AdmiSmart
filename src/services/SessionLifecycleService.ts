import { EntityManager } from "typeorm";
import { AppDataSource } from "../data-source";
import { CandidateAnswer } from "../entity/CandidateAnswer";
import { Session } from "../entity/Session";
import { SessionQuestion } from "../entity/SessionQuestion";
import { SessionStatus } from "../enums/SessionStatus";
import { HttpError } from "../utils/HttpError";

export type SessionProgressAnswer = {
  questionId: number;
  selectedOptionsIds?: number[];
  textAnswer?: string;
};

export class SessionLifecycleService {
  async getOwnedSession(
    sessionId: number,
    userId: number,
    manager: EntityManager = AppDataSource.manager,
  ): Promise<Session> {
    if (!Number.isInteger(sessionId) || sessionId <= 0) {
      throw new HttpError(400, "Invalid session id");
    }

    const session = await manager.getRepository(Session).findOne({
      where: { id: sessionId, candidat: { userId } },
      relations: ["candidat", "config", "configMain"],
    });

    if (!session) {
      throw new HttpError(404, "Session not found");
    }

    return this.expireIfNeeded(session, manager);
  }

  applyLifecycle(session: Session, durationMinutes?: number | null): void {
    const startedAt = new Date();
    session.startedAt = startedAt;
    session.status = SessionStatus.IN_PROGRESS;
    session.completed = false;
    session.abandonedAt = null;

    if (durationMinutes != null && Number(durationMinutes) > 0) {
      session.expiresAt = new Date(startedAt.getTime() + Number(durationMinutes) * 60_000);
    } else {
      session.expiresAt = null;
    }
  }

  async saveProgress(
    sessionId: number,
    userId: number,
    answers: SessionProgressAnswer[],
  ): Promise<{ sessionId: number; savedAnswers: number }> {
    if (!Array.isArray(answers)) {
      throw new HttpError(400, "Answers must be an array");
    }

    return AppDataSource.transaction(async (manager) => {
      const session = await this.getOwnedSession(sessionId, userId, manager);
      if (session.status !== SessionStatus.IN_PROGRESS) {
        throw new HttpError(409, `Session is ${session.status.toLowerCase()}`);
      }

      const sessionQuestionRepo = manager.getRepository(SessionQuestion);
      const answerRepo = manager.getRepository(CandidateAnswer);
      let savedAnswers = 0;

      for (const answer of answers) {
        if (!answer || !Number.isInteger(answer.questionId)) continue;

        const sessionQuestion = await sessionQuestionRepo.findOne({
          where: { session: { id: sessionId }, question: { id: answer.questionId } },
          relations: ["question", "question.options"],
        });
        if (!sessionQuestion) continue;

        const selectedOptionIds = Array.isArray(answer.selectedOptionsIds)
          ? [...new Set(answer.selectedOptionsIds.filter((id) => Number.isInteger(id)))]
          : [];

        const validIds = new Set((sessionQuestion.question.options ?? []).map((option) => option.id));
        if (selectedOptionIds.some((id) => !validIds.has(id))) {
          throw new HttpError(400, `Question ${answer.questionId} contains invalid option IDs`);
        }

        const existing = await answerRepo.findOne({
          where: { sessionQuestion: { id: sessionQuestion.id } },
        });

        const draft = existing ?? answerRepo.create({ sessionQuestion });
        draft.selectedOptionIds = selectedOptionIds;
        draft.textAnswer = answer.textAnswer?.trim() || undefined;
        await answerRepo.save(draft);
        savedAnswers += 1;
      }

      return { sessionId, savedAnswers };
    });
  }

  async abandon(
    sessionId: number,
    userId: number,
    answers: SessionProgressAnswer[] = [],
  ): Promise<{ sessionId: number; status: SessionStatus }> {
    return AppDataSource.transaction(async (manager) => {
      const session = await this.getOwnedSession(sessionId, userId, manager);

      if (session.status === SessionStatus.COMPLETED) {
        throw new HttpError(409, "Session is already completed");
      }
      if (session.status === SessionStatus.EXPIRED) {
        throw new HttpError(410, "Session has expired");
      }
      if (session.status === SessionStatus.ABANDONED) {
        return { sessionId, status: session.status };
      }

      if (answers.length > 0) {
        await this.saveProgressInTransaction(manager, sessionId, answers);
      }

      session.status = SessionStatus.ABANDONED;
      session.completed = false;
      session.abandonedAt = new Date();
      await manager.getRepository(Session).save(session);

      return { sessionId, status: session.status };
    });
  }

  async expireIfNeeded(session: Session, manager: EntityManager): Promise<Session> {
    if (
      session.status === SessionStatus.IN_PROGRESS
      && session.expiresAt
      && session.expiresAt.getTime() <= Date.now()
    ) {
      session.status = SessionStatus.EXPIRED;
      session.completed = false;
      await manager.getRepository(Session).save(session);
    }

    return session;
  }

  private async saveProgressInTransaction(
    manager: EntityManager,
    sessionId: number,
    answers: SessionProgressAnswer[],
  ): Promise<void> {
    const sessionQuestionRepo = manager.getRepository(SessionQuestion);
    const answerRepo = manager.getRepository(CandidateAnswer);

    for (const answer of answers) {
      if (!answer || !Number.isInteger(answer.questionId)) continue;

      const sessionQuestion = await sessionQuestionRepo.findOne({
        where: { session: { id: sessionId }, question: { id: answer.questionId } },
        relations: ["question", "question.options"],
      });
      if (!sessionQuestion) continue;

      const selectedOptionIds = Array.isArray(answer.selectedOptionsIds)
        ? [...new Set(answer.selectedOptionsIds.filter((id) => Number.isInteger(id)))]
        : [];

      const validIds = new Set((sessionQuestion.question.options ?? []).map((option) => option.id));
      if (selectedOptionIds.some((id) => !validIds.has(id))) continue;

      const existing = await answerRepo.findOne({
        where: { sessionQuestion: { id: sessionQuestion.id } },
      });
      const draft = existing ?? answerRepo.create({ sessionQuestion });
      draft.selectedOptionIds = selectedOptionIds;
      draft.textAnswer = answer.textAnswer?.trim() || undefined;
      await answerRepo.save(draft);
    }
  }
}

export const sessionLifecycleService = new SessionLifecycleService();
