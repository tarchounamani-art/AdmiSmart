"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TestService = void 0;
const data_source_1 = require("../../data-source");
const Session_1 = require("../../entity/Session");
const SessionQuestion_1 = require("../../entity/SessionQuestion");
const CandidateAnswer_1 = require("../../entity/CandidateAnswer");
const Question_1 = require("../../entity/Question");
const Config_1 = require("../../entity/Config");
const Candidat_1 = require("../../entity/Candidat");
const QuestionType_1 = require("../../enums/QuestionType");
const EvaluationService_1 = require("./EvaluationService");
class TestService {
    // Start a test session
    async startTest(candidatId, language, testCategory) {
        return await data_source_1.AppDataSource.transaction(async (manager) => {
            const sessionRepo = manager.getRepository(Session_1.Session);
            const candidatRepo = manager.getRepository(Candidat_1.Candidat);
            const configRepo = manager.getRepository(Config_1.Config);
            const questionRepo = manager.getRepository(Question_1.Question);
            const sessionQuestionRepo = manager.getRepository(SessionQuestion_1.SessionQuestion);
            const candidat = await candidatRepo.findOne({
                where: { user: { userId: candidatId } },
                relations: ["user"]
            });
            if (!candidat)
                throw new Error("Candidat not found");
            const config = await configRepo.findOne({
                where: { language, testCategory, isActive: true }
            });
            if (!config)
                throw new Error("Config not found");
            // Create session and persist the selected language
            const session = sessionRepo.create({
                candidat,
                config,
                language,
                completed: false
            });
            await sessionRepo.save(session);
            if (config.testCategory === "CECRL") {
                // Fetch questions per level
                const allQuestions = [];
                for (const [level, count] of Object.entries(config.questionsPerLevel)) {
                    const questions = await questionRepo.find({
                        where: { language, languageLevel: level, questionCategory: config.testCategory, questionType: QuestionType_1.QuestionType.QCM },
                        take: count,
                        relations: ["options"]
                    });
                    console.log("questions : ", questions.slice(0, 10));
                    if (questions.length < count) {
                        throw new Error(`Not enough questions for level ${level}`);
                    }
                    allQuestions.push(...questions);
                }
                if (allQuestions.length === 0) {
                    throw new Error("No questions found");
                }
                // Shuffle questions
                allQuestions.sort(() => Math.random() - 0.5);
                // Insert session questions
                const sessionQuestions = allQuestions.map((q, index) => sessionQuestionRepo.create({
                    sessionId: session.id,
                    question: q,
                    order: index + 1
                }));
                await sessionQuestionRepo.save(sessionQuestions);
                return {
                    ...session,
                    languageSessionQuestions: sessionQuestions
                };
            }
            else {
                // const allQuestions: Question[] = [];
                // for (const [level, count] of Object.entries(config.questionsPerDifficulty)) {
                // }
            }
        });
    }
    // Get questions for a session
    async getQuestions(sessionId) {
        const repo = data_source_1.AppDataSource.getRepository(SessionQuestion_1.SessionQuestion);
        return repo.find({
            where: { session: { id: sessionId } },
            relations: ["question", "question.options"],
            order: { order: "ASC" }
        });
    }
    // Submit all answers at once
    async submitTest(sessionId, answers) {
        const sessionRepo = data_source_1.AppDataSource.getRepository(Session_1.Session);
        const sessionQuestionRepo = data_source_1.AppDataSource.getRepository(SessionQuestion_1.SessionQuestion);
        const answerRepo = data_source_1.AppDataSource.getRepository(CandidateAnswer_1.CandidateAnswer);
        const session = await sessionRepo.findOne({
            where: { id: sessionId },
            relations: ["config"]
        });
        if (!session)
            throw new Error("Session not found");
        if (session.completed)
            throw new Error("Test already submitted");
        // Load session questions
        const sessionQuestions = await sessionQuestionRepo.find({
            where: { session: { id: sessionId } },
            relations: ["question", "question.options"]
        });
        console.log("SESSION ID:", sessionId);
        console.log("SESSION QUESTIONS:", sessionQuestions);
        sessionQuestions.forEach(sq => {
            console.log("SessionQuestion:", sq.id, "Session:", sq.session?.id, "Question:", sq.question?.id);
        });
        const sqMap = new Map(sessionQuestions.map(sq => [sq.question.id, sq.question.options]));
        // Create CandidateAnswer entities
        const candidateAnswers = answers.map(a => {
            const sq = sqMap.get(a.questionId);
            if (!sq)
                throw new Error(`Question ${a.questionId} not in session`);
            const sessionQuestion = sessionQuestions.find(sq => sq.question.id === a.questionId);
            return answerRepo.create({ sessionQuestion: sessionQuestion, selectedOptionIds: a.selectedOptionsIds });
        });
        // Save all answers in batch
        await answerRepo.save(candidateAnswers);
        // Evaluate
        const evaluationService = new EvaluationService_1.EvaluationService();
        const evaluationInputs = sessionQuestions.map(sq => {
            const ans = candidateAnswers.find(a => a.sessionQuestion.id === sq.id);
            return { sessionQuestion: sq, selectedOptionIds: ans?.selectedOptionIds ?? [] };
        });
        const result = evaluationService.evaluate(evaluationInputs, session.config);
        // Save session result
        session.completed = true;
        session.CECRL_Score = result.globalPercentage;
        session.CECRL_LEVEL = result.finalLevel ?? null;
        await sessionRepo.save(session);
        return result;
    }
}
exports.TestService = TestService;
