"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TestService = void 0;
const data_source_1 = require("../../data-source");
const Session_1 = require("../../entity/Session");
const SessionQuestion_1 = require("../../entity/SessionQuestion");
const CandidateAnswer_1 = require("../../entity/CandidateAnswer");
const Question_1 = require("../../entity/Question");
const Config_1 = require("../../entity/Config");
const Program_1 = require("../../entity/Program");
const Candidat_1 = require("../../entity/Candidat");
const Language_1 = require("../../enums/Language");
// import { EvaluationService } from "./EvaluationService";
//import { Level } from "../../enums/Level";
const QuestionType_1 = require("../../enums/QuestionType");
const EvaluationService_1 = require("./EvaluationService");
const TestCategory_1 = require("../../enums/TestCategory");
const typeorm_1 = require("typeorm");
const ConfigMain_1 = require("../../entity/ConfigMain");
const MainQuestionGenerationService_1 = require("../MainQuestionGenerationService");
class TestService {
    syncSessionCecrlFromCandidate(session, candidat, language) {
        if (language === Language_1.Language.EN) {
            session.CECRL_Score = candidat.CECRL_EN_SCORE ?? null;
            session.CECRL_LEVEL = candidat.CECRL_EN_LEVEL ?? null;
            return;
        }
        if (language === Language_1.Language.FR) {
            session.CECRL_Score = candidat.CECRL_FR_SCORE ?? null;
            session.CECRL_LEVEL = candidat.CECRL_FR_LEVEL ?? null;
        }
    }
    async startMainTestSession(manager, candidat, language, testCategory, programId) {
        // TODO: implement MAIN_TEST logic here
        // The CECRL-specific logic has been isolated below; this branch is intentionally kept for your custom MAIN_TEST flow.
        if (!programId) {
            throw new Error("Program id is required for MAIN_TEST");
        }
        if (!language) {
            throw new Error("Language is required for MAIN_TEST");
        }
        const sessionRepo = manager.getRepository(Session_1.Session);
        const programRepo = manager.getRepository(Program_1.Program);
        const configMainRepo = manager.getRepository(ConfigMain_1.ConfigMain);
        const config = await configMainRepo.findOne({
            where: { isActive: true }
        });
        if (!config)
            throw new Error("Config not found for MAIN_TEST ");
        const program = await programRepo.findOne({
            where: { id: programId },
            relations: [
                "programDimensions",
                "programDimensions.dimension",
                "programDimensions.criteria",
                "programDimensions.criteria.criterion",
            ],
        });
        if (!program) {
            throw new Error("Program not found");
        }
        const programSnapshot = {
            id: program.id,
            name: program.name,
            description: program.description ?? null,
            createdAt: program.createdAt ?? null,
            updatedAt: program.updatedAt ?? null,
            dimensions: (program.programDimensions ?? []).map((pd) => ({
                id: pd.dimensionId ?? pd.dimension?.id,
                name: pd.dimension?.name ?? null,
                weight: Number(pd.dimensionWeight ?? 0),
                description: pd.dimension?.description ?? null,
                criteria: (pd.criteria ?? []).map((pc) => ({
                    id: pc.criterionId ?? pc.criterion?.id,
                    name: pc.criterion?.name ?? null,
                    description: pc.criterion?.description ?? null,
                    weight: Number(pc.weight ?? 0),
                    order: Number(pc.order ?? pc.criterion?.order ?? 0),
                    isActive: pc.isActive ?? true,
                })),
            })),
        };
        const session = sessionRepo.create({
            candidat,
            language,
            testCategory,
            configMain: config,
            programSnapshot,
            completed: false,
            CECRL_Score: null,
            CECRL_LEVEL: null,
        });
        this.syncSessionCecrlFromCandidate(session, candidat, language);
        await sessionRepo.save(session);
        try {
            const aiQuestions = await MainQuestionGenerationService_1.mainQuestionGenerationService.generateMainTestQuestions({
                language,
                educationalLevel: candidat.educationLevel ?? undefined,
                interest: undefined,
                duration: config.duration,
                questionsPerType: config.questionsPerType ?? {
                    QCM: 0,
                    QROC: 0,
                    WRITING: 0,
                },
                program: {
                    id: program.id,
                    name: program.name,
                    description: program.description ?? undefined,
                    dimensions: (program.programDimensions ?? []).map((pd) => ({
                        id: pd.dimensionId ?? pd.dimension?.id,
                        name: pd.dimension?.name ?? undefined,
                        weight: Number(pd.dimensionWeight ?? 0),
                        description: pd.dimension?.description ?? undefined,
                        criteria: (pd.criteria ?? []).map((pc) => ({
                            id: pc.criterionId ?? pc.criterion?.id,
                            name: pc.criterion?.name ?? undefined,
                            weight: Number(pc.weight ?? 0),
                            order: Number(pc.order ?? pc.criterion?.order ?? 0),
                        })),
                    })),
                },
            });
            if (Array.isArray(aiQuestions) && aiQuestions.length > 0) {
                console.log("AI-generated main test questions:", aiQuestions.length);
            }
        }
        catch (error) {
            console.warn("Main test AI generation failed, continuing without AI-generated questions:", error.message);
        }
        return {
            ...session,
            programSnapshot,
        };
    }
    async startCecrlTestSession(manager, candidat, language, testCategory) {
        const sessionRepo = manager.getRepository(Session_1.Session);
        const configRepo = manager.getRepository(Config_1.Config);
        const questionRepo = manager.getRepository(Question_1.Question);
        const sessionQuestionRepo = manager.getRepository(SessionQuestion_1.SessionQuestion);
        if (language === Language_1.Language.EN && candidat.CECRL_EN_COMPLETED) {
            throw new Error("Candidate has already completed the English CECRL test");
        }
        if (language === Language_1.Language.FR && candidat.CECRL_FR_COMPLETED) {
            throw new Error("Candidate has already completed the French CECRL test");
        }
        const config = await configRepo.findOne({
            where: { language, isActive: true }
        });
        if (!config)
            throw new Error("Config not found");
        const session = sessionRepo.create({
            candidat,
            config,
            language,
            testCategory,
            completed: false,
            CECRL_Score: null,
            CECRL_LEVEL: null,
        });
        this.syncSessionCecrlFromCandidate(session, candidat, language);
        await sessionRepo.save(session);
        const allQuestions = [];
        for (const [level, count] of Object.entries(config.questionsPerLevel)) {
            const rawIds = await questionRepo.createQueryBuilder('question')
                .select('question.id', 'id')
                .where('question.language = :language', { language })
                .andWhere('question.languageLevel = :level', { level })
                .andWhere('question.questionCategory = :category', { category: session.testCategory })
                .andWhere('question.questionType = :qtype', { qtype: QuestionType_1.QuestionType.QCM })
                .orderBy('RANDOM()')
                .take(Number(count))
                .getRawMany();
            const ids = rawIds.map((r) => r.id);
            if (ids.length < Number(count)) {
                throw new Error(`Not enough questions for level ${level}`);
            }
            const questions = await questionRepo.find({
                where: { id: (0, typeorm_1.In)(ids) },
                relations: ['options']
            });
            allQuestions.push(...questions);
        }
        if (allQuestions.length === 0) {
            throw new Error("No questions found");
        }
        allQuestions.sort(() => Math.random() - 0.5);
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
    // Start a test session
    async startTest(candidatId, language, testCategory, programId) {
        return await data_source_1.AppDataSource.transaction(async (manager) => {
            const candidatRepo = manager.getRepository(Candidat_1.Candidat);
            const candidat = await candidatRepo.findOne({
                where: { user: { userId: candidatId } },
                relations: ["user"]
            });
            if (!candidat)
                throw new Error("Candidat not found");
            if (testCategory === TestCategory_1.TestCategory.MAIN_TEST) {
                return this.startMainTestSession(manager, candidat, language, testCategory, programId);
            }
            return this.startCecrlTestSession(manager, candidat, language, testCategory);
        });
    }
    async getCecrlSessionForAction(sessionId) {
        const sessionRepo = data_source_1.AppDataSource.getRepository(Session_1.Session);
        const session = await sessionRepo.findOne({
            where: { id: sessionId },
            relations: ["config", "candidat"]
        });
        if (!session) {
            throw new Error("Session not found");
        }
        if (session.testCategory !== TestCategory_1.TestCategory.CECRL) {
            throw new Error("This action is only available for CECRL test sessions");
        }
        return session;
    }
    // Get questions for a session
    async getQuestions(sessionId) {
        await this.getCecrlSessionForAction(sessionId);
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
        const session = await this.getCecrlSessionForAction(sessionId);
        if (session.completed)
            throw new Error("Test already submitted");
        if (!session.config) {
            throw new Error("CECRL config is required for evaluation");
        }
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
        // Persist per-answer correctness (for QCMs we treat exact-match as correct)
        const answersToUpdate = candidateAnswers.map(a => {
            const sq = a.sessionQuestion;
            const fullSq = sessionQuestions.find(s => s.id === sq.id);
            const question = fullSq?.question;
            const correctIds = (question?.options ?? []).filter((o) => o.isCorrect === true).map((o) => o.id).sort();
            const selected = (a.selectedOptionIds ?? []).slice().sort();
            a.isCorrect = JSON.stringify(correctIds) === JSON.stringify(selected);
            return a;
        });
        await answerRepo.save(answersToUpdate);
        // Save session result
        session.completed = true;
        session.CECRL_Score = result.globalPercentage;
        session.CECRL_LEVEL = result.finalLevel ?? null;
        await sessionRepo.save(session);
        // Update candidat with CECRL results (per language)
        if (session.candidat) {
            const candidatRepo = data_source_1.AppDataSource.getRepository(Candidat_1.Candidat);
            const candidat = await candidatRepo.findOne({ where: { userId: session.candidat.userId } });
            if (candidat) {
                if (session.language === Language_1.Language.EN) {
                    candidat.CECRL_EN_SCORE = result.globalPercentage;
                    candidat.CECRL_EN_LEVEL = result.finalLevel ?? null;
                    candidat.CECRL_EN_COMPLETED = true;
                }
                else if (session.language === Language_1.Language.FR) {
                    candidat.CECRL_FR_SCORE = result.globalPercentage;
                    candidat.CECRL_FR_LEVEL = result.finalLevel ?? null;
                    candidat.CECRL_FR_COMPLETED = true;
                }
                await candidatRepo.save(candidat);
            }
        }
        return {
            sessionId: session.id,
            language: session.language,
            testCategory: session.testCategory,
            completed: session.completed,
            CECRL_Score: session.CECRL_Score,
            CECRL_LEVEL: session.CECRL_LEVEL,
            ...result,
        };
    }
}
exports.TestService = TestService;
