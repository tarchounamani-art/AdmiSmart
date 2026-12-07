"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sessionLifecycleService = exports.SessionLifecycleService = void 0;
const data_source_1 = require("../data-source");
const CandidateAnswer_1 = require("../entity/CandidateAnswer");
const Session_1 = require("../entity/Session");
const SessionQuestion_1 = require("../entity/SessionQuestion");
const SessionStatus_1 = require("../enums/SessionStatus");
const HttpError_1 = require("../utils/HttpError");
class SessionLifecycleService {
    async getOwnedSession(sessionId, userId, manager = data_source_1.AppDataSource.manager) {
        if (!Number.isInteger(sessionId) || sessionId <= 0) {
            throw new HttpError_1.HttpError(400, "Invalid session id");
        }
        const session = await manager.getRepository(Session_1.Session).findOne({
            where: { id: sessionId, candidat: { userId } },
            relations: ["candidat", "config", "configMain"],
        });
        if (!session) {
            throw new HttpError_1.HttpError(404, "Session not found");
        }
        return this.expireIfNeeded(session, manager);
    }
    applyLifecycle(session, durationMinutes) {
        const startedAt = new Date();
        session.startedAt = startedAt;
        session.status = SessionStatus_1.SessionStatus.IN_PROGRESS;
        session.completed = false;
        session.abandonedAt = null;
        if (durationMinutes != null && Number(durationMinutes) > 0) {
            session.expiresAt = new Date(startedAt.getTime() + Number(durationMinutes) * 60000);
        }
        else {
            session.expiresAt = null;
        }
    }
    async saveProgress(sessionId, userId, answers) {
        if (!Array.isArray(answers)) {
            throw new HttpError_1.HttpError(400, "Answers must be an array");
        }
        return data_source_1.AppDataSource.transaction(async (manager) => {
            const session = await this.getOwnedSession(sessionId, userId, manager);
            if (session.status !== SessionStatus_1.SessionStatus.IN_PROGRESS) {
                throw new HttpError_1.HttpError(409, `Session is ${session.status.toLowerCase()}`);
            }
            const sessionQuestionRepo = manager.getRepository(SessionQuestion_1.SessionQuestion);
            const answerRepo = manager.getRepository(CandidateAnswer_1.CandidateAnswer);
            let savedAnswers = 0;
            for (const answer of answers) {
                if (!answer || !Number.isInteger(answer.questionId))
                    continue;
                const sessionQuestion = await sessionQuestionRepo.findOne({
                    where: { session: { id: sessionId }, question: { id: answer.questionId } },
                    relations: ["question", "question.options"],
                });
                if (!sessionQuestion)
                    continue;
                const selectedOptionIds = Array.isArray(answer.selectedOptionsIds)
                    ? [...new Set(answer.selectedOptionsIds.filter((id) => Number.isInteger(id)))]
                    : [];
                const validIds = new Set((sessionQuestion.question.options ?? []).map((option) => option.id));
                if (selectedOptionIds.some((id) => !validIds.has(id))) {
                    throw new HttpError_1.HttpError(400, `Question ${answer.questionId} contains invalid option IDs`);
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
    async abandon(sessionId, userId, answers = []) {
        return data_source_1.AppDataSource.transaction(async (manager) => {
            const session = await this.getOwnedSession(sessionId, userId, manager);
            if (session.status === SessionStatus_1.SessionStatus.COMPLETED) {
                throw new HttpError_1.HttpError(409, "Session is already completed");
            }
            if (session.status === SessionStatus_1.SessionStatus.EXPIRED) {
                throw new HttpError_1.HttpError(410, "Session has expired");
            }
            if (session.status === SessionStatus_1.SessionStatus.ABANDONED) {
                return { sessionId, status: session.status };
            }
            if (answers.length > 0) {
                await this.saveProgressInTransaction(manager, sessionId, answers);
            }
            session.status = SessionStatus_1.SessionStatus.ABANDONED;
            session.completed = false;
            session.abandonedAt = new Date();
            await manager.getRepository(Session_1.Session).save(session);
            return { sessionId, status: session.status };
        });
    }
    async expireIfNeeded(session, manager) {
        if (session.status === SessionStatus_1.SessionStatus.IN_PROGRESS
            && session.expiresAt
            && session.expiresAt.getTime() <= Date.now()) {
            session.status = SessionStatus_1.SessionStatus.EXPIRED;
            session.completed = false;
            await manager.getRepository(Session_1.Session).save(session);
        }
        return session;
    }
    async saveProgressInTransaction(manager, sessionId, answers) {
        const sessionQuestionRepo = manager.getRepository(SessionQuestion_1.SessionQuestion);
        const answerRepo = manager.getRepository(CandidateAnswer_1.CandidateAnswer);
        for (const answer of answers) {
            if (!answer || !Number.isInteger(answer.questionId))
                continue;
            const sessionQuestion = await sessionQuestionRepo.findOne({
                where: { session: { id: sessionId }, question: { id: answer.questionId } },
                relations: ["question", "question.options"],
            });
            if (!sessionQuestion)
                continue;
            const selectedOptionIds = Array.isArray(answer.selectedOptionsIds)
                ? [...new Set(answer.selectedOptionsIds.filter((id) => Number.isInteger(id)))]
                : [];
            const validIds = new Set((sessionQuestion.question.options ?? []).map((option) => option.id));
            if (selectedOptionIds.some((id) => !validIds.has(id)))
                continue;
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
exports.SessionLifecycleService = SessionLifecycleService;
exports.sessionLifecycleService = new SessionLifecycleService();
