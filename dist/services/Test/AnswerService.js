"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnswerService = void 0;
const data_source_1 = require("../../data-source");
const CandidateAnswer_1 = require("../../entity/CandidateAnswer");
const SessionQuestion_1 = require("../../entity/SessionQuestion");
class AnswerService {
    async submitAnswer(sessionQuestionId, selectedOptionIds, // ✅ Array not single ID
    text) {
        const repo = data_source_1.AppDataSource.getRepository(CandidateAnswer_1.CandidateAnswer);
        const sessionQuestionRepo = data_source_1.AppDataSource.getRepository(SessionQuestion_1.SessionQuestion);
        // ✅ Validate session question exists
        const sessionQuestion = await sessionQuestionRepo.findOne({
            where: { id: sessionQuestionId }
        });
        if (!sessionQuestion)
            throw new Error("Session question not found");
        const answer = new CandidateAnswer_1.CandidateAnswer();
        answer.sessionQuestion = sessionQuestion;
        answer.selectedOptionIds = selectedOptionIds ?? []; // ✅ Array of numbers, never null
        answer.textAnswer = text;
        await repo.save(answer);
        return { success: true };
    }
}
exports.AnswerService = AnswerService;
