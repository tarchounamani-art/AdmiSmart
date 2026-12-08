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
const Language_1 = require("../../enums/Language");
// import { EvaluationService } from "./EvaluationService";
//import { Level } from "../../enums/Level";
const QuestionType_1 = require("../../enums/QuestionType");
const EvaluationService_1 = require("./EvaluationService");
const TestCategory_1 = require("../../enums/TestCategory");
const typeorm_1 = require("typeorm");
const ConfigMain_1 = require("../../entity/ConfigMain");
const MainQuestionGenerationService_1 = require("../MainQuestionGenerationService");
const QuestionCriteriaMappingService_1 = require("../QuestionCriteriaMappingService");
const AiQuestionPersistenceService_1 = require("../AiQuestionPersistenceService");
const ProgramSnapshotService_1 = require("../ProgramSnapshotService");
const HttpError_1 = require("../../utils/HttpError");
const SessionStatus_1 = require("../../enums/SessionStatus");
const SessionLifecycleService_1 = require("../SessionLifecycleService");
const promises_1 = require("fs/promises");
const candidateAnswerMediaStorage_1 = require("../../utils/candidateAnswerMediaStorage");
/** Languages in which a MAIN_TEST can be generated. */
const MAIN_TEST_LANGUAGES = [Language_1.Language.EN, Language_1.Language.FR];
/** Trimmed candidate profile value, or undefined when blank (whitespace collapsed, length capped). */
function profileText(value, maxLength) {
    const text = (value ?? "").replace(/\s+/g, " ").trim().slice(0, maxLength);
    return text || undefined;
}
/** Question as sent to the candidate during an active test: no isCorrect, no expectation. */
function toCandidateQuestion(sessionQuestionId, order, question, selectedOptionIds = [], textAnswer, mediaConfig) {
    return {
        sessionQuestionId,
        order,
        id: question.id,
        text: question.text,
        questionType: question.questionType,
        questionCategory: question.questionCategory,
        language: question.language,
        languageLevel: question.languageLevel,
        difficulty: question.difficulty,
        isAiGenerated: question.isAiGenerated,
        selectedOptionIds,
        textAnswer: textAnswer ?? null,
        minLength: question.minLength,
        maxLength: question.maxLength,
        recordingConfig: question.questionType === QuestionType_1.QuestionType.MEDIA ? {
            mode: mediaConfig?.mediaType ?? question.recordingMode ?? "AUDIO",
            minDurationSeconds: mediaConfig?.minDurationSeconds ?? question.minDurationSeconds ?? 10,
            maxDurationSeconds: mediaConfig?.maxDurationSeconds ?? question.maxDurationSeconds ?? 120,
        } : undefined,
        instructions: question.questionType === QuestionType_1.QuestionType.MEDIA ? mediaConfig?.mediaQuestionPrompt ?? null : undefined,
        options: (question.options ?? []).map(({ id, text }) => ({ id, text })),
    };
}
function toQuestionCriteriaMappingQuestion(question, instructions) {
    const correctOption = question.options?.find((option) => option.isCorrect);
    return {
        statement: question.text,
        questionType: question.questionType,
        instructions: question.questionType === QuestionType_1.QuestionType.MEDIA ? instructions ?? null : null,
        expectedAnswer: question.questionType === QuestionType_1.QuestionType.QCM
            ? correctOption?.text ?? null
            : question.expectation ?? null,
    };
}
function toGeneratedQuestionCriteriaMappingQuestion(question, instructions) {
    return {
        statement: question.question,
        questionType: question.type,
        instructions: question.type === "MEDIA" ? instructions ?? null : null,
        expectedAnswer: question.type === "QROC"
            ? [question.correctAnswer, ...(question.options ?? [])].filter(Boolean).join("; ") || null
            : question.correctAnswer ?? question.expectation ?? null,
    };
}
/** Maps a failure of the existing AI HTTP integration to an HTTP status (the integration itself is unchanged). */
function toAiServiceHttpError(error) {
    const message = error?.message ?? "unknown error";
    if (/timed out/i.test(message)) {
        return new HttpError_1.HttpError(504, `The AI question service did not answer in time: ${message}`);
    }
    if (/fetch failed|ECONNREFUSED|ENOTFOUND|EAI_AGAIN|socket|network/i.test(message)) {
        return new HttpError_1.HttpError(503, "The AI question service is unavailable. Please try again later.");
    }
    // Google Gemini overloaded / rate-limited (the AI service already retried and tried its fallback model).
    if (/overloaded|high demand|UNAVAILABLE|RESOURCE_EXHAUSTED|\b(429|503)\b/i.test(message)) {
        return new HttpError_1.HttpError(503, "The AI provider (Google Gemini) is temporarily overloaded. Please try again in a few minutes.");
    }
    return new HttpError_1.HttpError(502, `The AI question service failed to generate the test: ${message}`);
}
class TestService {
    async getFallbackQuestions(programId, language, questionsPerType) {
        const questionPool = await data_source_1.AppDataSource.getRepository(Question_1.Question).find({
            where: {
                language,
                questionCategory: TestCategory_1.TestCategory.MAIN_TEST,
                isAiGenerated: true,
                program: { id: programId },
            },
            relations: { options: true },
            order: { id: "DESC" },
        });
        const selectedQuestions = [];
        for (const [type, rawCount] of Object.entries(questionsPerType)) {
            const count = Number(rawCount ?? 0);
            if (count <= 0)
                continue;
            const matchingQuestions = questionPool.filter((question) => question.questionType === type);
            if (matchingQuestions.length < count)
                return null;
            selectedQuestions.push(...matchingQuestions.slice(0, count));
        }
        return selectedQuestions;
    }
    initializeSessionCecrlResult(session) {
        session.CECRL_Score = null;
        session.CECRL_LEVEL = null;
    }
    /**
     * MAIN_TEST start, in this order:
     *  1. validate candidate, program and active config (no DB write)
      *  2. call the Python AI service; if generation/validation fails, use a compatible prior question set
      *  3. validate the generated questions before any writes
     *  4. ONE transaction: save questions + QCM options, create the session, link questions to the session.
      * Any failure without a complete compatible fallback -> HttpError and no session is created.
     */
    async startMainTestSession(candidatUserId, language, testCategory, programId) {
        if (!programId) {
            throw new HttpError_1.HttpError(400, "Program id is required for MAIN_TEST");
        }
        if (!language) {
            throw new HttpError_1.HttpError(400, "Language is required for MAIN_TEST");
        }
        if (!MAIN_TEST_LANGUAGES.includes(language)) {
            throw new HttpError_1.HttpError(400, `MAIN_TEST is available in ${MAIN_TEST_LANGUAGES.join(" or ")} only (received '${language}')`);
        }
        const candidat = await data_source_1.AppDataSource.getRepository(Candidat_1.Candidat).findOne({
            where: { user: { userId: candidatUserId } },
            relations: ["user"],
        });
        if (!candidat)
            throw new HttpError_1.HttpError(404, "Candidat not found");
        // Full program configuration from PostgreSQL. This exact object is sent to the AI service,
        // stored on the session (programSnapshot, JSONB) and returned: evaluation will use it, never the live tables.
        const programSnapshot = await ProgramSnapshotService_1.programSnapshotService.buildProgramSnapshot(programId);
        ProgramSnapshotService_1.programSnapshotService.assertUsableForGeneration(programSnapshot);
        const configRepository = data_source_1.AppDataSource.getRepository(ConfigMain_1.ConfigMain);
        let config = await configRepository.findOne({
            where: {
                isActive: true,
                language,
                program: { id: programSnapshot.id },
            },
            order: { id: "DESC" },
            relations: ["program"],
        });
        // Backward compatibility for configurations created before language/program scoping existed.
        if (!config) {
            const legacyConfigs = await configRepository.find({
                where: { isActive: true },
                order: { id: "DESC" },
                relations: ["program"],
            });
            config = legacyConfigs.find((candidate) => !candidate.language || !candidate.program) ?? null;
        }
        if (!config) {
            throw new HttpError_1.HttpError(409, `No active MAIN_TEST configuration exists for ${language} and program ${programSnapshot.id}`);
        }
        const rawQuestionsPerType = config.questionsPerType;
        const questionsPerType = rawQuestionsPerType
            ? Object.fromEntries(Object.entries(rawQuestionsPerType)
                .filter(([type]) => type !== "mediaQuestionPrompt")
                .map(([type, count]) => [type, Number(count) || 0]))
            : { QCM: 0, QROC: 0, WRITING: 0, MEDIA: 0 };
        const aiQuestionCounts = {
            QCM: Number(questionsPerType.QCM ?? 0),
            QROC: Number(questionsPerType.QROC ?? 0),
            WRITING: Number(questionsPerType.WRITING ?? 0),
        };
        const mediaQuestionCount = Number(questionsPerType.MEDIA ?? 0);
        if (Object.values(aiQuestionCounts).reduce((sum, count) => sum + count, mediaQuestionCount) <= 0) {
            throw new HttpError_1.HttpError(409, "The active MAIN_TEST configuration does not request any question");
        }
        if (!Number.isInteger(mediaQuestionCount) || mediaQuestionCount < 1) {
            throw new HttpError_1.HttpError(409, "The active MAIN_TEST configuration must include at least one recorded-response question");
        }
        const questionRepository = data_source_1.AppDataSource.getRepository(Question_1.Question);
        const baseMediaQuery = () => questionRepository
            .createQueryBuilder("question")
            .leftJoinAndSelect("question.options", "option")
            .where("question.language = :language", { language })
            .andWhere("question.questionCategory = :category", { category: TestCategory_1.TestCategory.MAIN_TEST })
            .andWhere("question.questionType = :type", { type: QuestionType_1.QuestionType.MEDIA })
            .andWhere("question.isAiGenerated = :isAiGenerated", { isAiGenerated: false })
            .orderBy("question.id", "ASC");
        const programMediaQuestions = await baseMediaQuery()
            .andWhere("question.programId = :programId", { programId: programSnapshot.id })
            .take(mediaQuestionCount)
            .getMany();
        const remainingMediaQuestionCount = mediaQuestionCount - programMediaQuestions.length;
        const globalMediaQuestions = remainingMediaQuestionCount > 0
            ? await baseMediaQuery()
                .andWhere("question.programId IS NULL")
                .take(remainingMediaQuestionCount)
                .getMany()
            : [];
        const mediaQuestions = [...programMediaQuestions, ...globalMediaQuestions];
        const missingMediaQuestionCount = mediaQuestionCount - mediaQuestions.length;
        const nestedMediaPrompt = typeof rawQuestionsPerType?.mediaQuestionPrompt === "string"
            ? rawQuestionsPerType.mediaQuestionPrompt.trim()
            : "";
        const configuredPrompt = config.mediaQuestionPrompt?.trim()
            || nestedMediaPrompt
            || (language === Language_1.Language.FR
                ? "Présentez-vous et décrivez brièvement vos compétences pour ce programme."
                : "Introduce yourself and briefly describe your relevant skills for this program.");
        // MEDIA questions come from the question bank; only the other three types go to AI.
        let generatedQuestions = [];
        let fallbackQuestions = null;
        if (Object.values(aiQuestionCounts).some((count) => count > 0)) {
            try {
                generatedQuestions = await MainQuestionGenerationService_1.mainQuestionGenerationService.generateMainTestQuestions({
                    language,
                    educationalLevel: profileText(candidat.educationLevel, 100),
                    interest: profileText(candidat.interest, 300),
                    duration: config.duration,
                    questionsPerType: { ...aiQuestionCounts, MEDIA: 0 },
                    programSnapshot,
                });
                AiQuestionPersistenceService_1.aiQuestionPersistenceService.validate(generatedQuestions, { ...aiQuestionCounts, MEDIA: 0 });
            }
            catch (error) {
                try {
                    fallbackQuestions = await this.getFallbackQuestions(programSnapshot.id, language, aiQuestionCounts);
                }
                catch (fallbackError) {
                    console.error("Could not load compatible generated questions for fallback:", fallbackError);
                    throw new HttpError_1.HttpError(500, "Could not load stored questions for the fallback assessment.");
                }
                if (!fallbackQuestions) {
                    const generationError = toAiServiceHttpError(error);
                    throw new HttpError_1.HttpError(generationError.status, `${generationError.message} There are not enough stored generated questions for this program, language, and question mix.`);
                }
                console.warn(`Using ${fallbackQuestions.length} compatible stored MAIN_TEST questions after AI generation failed.`);
            }
        }
        const mediaInstructions = config.mediaQuestionPrompt ?? configuredPrompt;
        const aiQuestionsForMapping = fallbackQuestions
            ? fallbackQuestions.map((question) => toQuestionCriteriaMappingQuestion(question, mediaInstructions))
            : generatedQuestions.map((question) => toGeneratedQuestionCriteriaMappingQuestion(question, mediaInstructions));
        const mappingInputs = [
            ...aiQuestionsForMapping,
            ...mediaQuestions.map((question) => toQuestionCriteriaMappingQuestion(question, mediaInstructions)),
            ...Array.from({ length: missingMediaQuestionCount }, () => ({
                statement: configuredPrompt,
                questionType: QuestionType_1.QuestionType.MEDIA,
                instructions: mediaInstructions,
                expectedAnswer: null,
            })),
        ];
        const criterionMappings = await QuestionCriteriaMappingService_1.questionCriteriaMappingService.mapQuestions(mappingInputs, programSnapshot);
        // 4. Single transaction: questions + options + session + links. Any failure rolls everything back.
        try {
            return await data_source_1.AppDataSource.transaction(async (manager) => {
                let aiQuestions;
                if (fallbackQuestions) {
                    aiQuestions = fallbackQuestions;
                }
                else if (generatedQuestions.length > 0) {
                    aiQuestions = await AiQuestionPersistenceService_1.aiQuestionPersistenceService.saveGeneratedQuestions(manager, {
                        questions: generatedQuestions,
                        language,
                        program: { id: programSnapshot.id },
                    });
                }
                else {
                    aiQuestions = [];
                }
                const configuredMediaQuestions = [];
                if (missingMediaQuestionCount > 0) {
                    const mediaQuestionRepository = manager.getRepository(Question_1.Question);
                    for (let index = 0; index < missingMediaQuestionCount; index += 1) {
                        configuredMediaQuestions.push(await mediaQuestionRepository.save(mediaQuestionRepository.create({
                            text: configuredPrompt,
                            language,
                            languageLevel: null,
                            questionType: QuestionType_1.QuestionType.MEDIA,
                            questionCategory: TestCategory_1.TestCategory.MAIN_TEST,
                            program: { id: programSnapshot.id },
                            isAiGenerated: false,
                            expectation: null,
                            difficulty: 1,
                            recordingMode: config.mediaType,
                            minDurationSeconds: config.minDurationSeconds,
                            maxDurationSeconds: config.maxDurationSeconds,
                        })));
                    }
                }
                const questions = [...aiQuestions, ...mediaQuestions, ...configuredMediaQuestions];
                const sessionRepo = manager.getRepository(Session_1.Session);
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
                SessionLifecycleService_1.sessionLifecycleService.applyLifecycle(session, config.duration);
                this.initializeSessionCecrlResult(session);
                await sessionRepo.save(session);
                const links = await AiQuestionPersistenceService_1.aiQuestionPersistenceService.attachToSession(manager, session.id, questions);
                const evaluation = session.mainTestEvaluation ?? (0, Session_1.createInitialMainTestEvaluation)();
                session.mainTestEvaluation = {
                    ...evaluation,
                    questionCriteriaMappings: links.map((link, index) => ({
                        sessionQuestionId: link.id,
                        criterionIds: criterionMappings[index] ?? [],
                    })),
                };
                await sessionRepo.save(session);
                return {
                    sessionId: session.id,
                    id: session.id,
                    testCategory: session.testCategory,
                    language: session.language,
                    completed: session.completed,
                    status: session.status,
                    startedAt: session.startedAt,
                    expiresAt: session.expiresAt,
                    createdAt: session.createdAt,
                    configMain: { id: config.id, version: config.version, duration: config.duration },
                    programId: programSnapshot.id,
                    programSnapshot: session.programSnapshot,
                    mainTestEvaluation: session.mainTestEvaluation,
                    questions: links.map((link, index) => toCandidateQuestion(link.id, link.order, questions[index], [], undefined, config)),
                };
            });
        }
        catch (error) {
            console.error("MAIN_TEST persistence failed, transaction rolled back:", error.message);
            throw new HttpError_1.HttpError(500, "Could not save the generated test. Nothing was saved, please try again.");
        }
    }
    async startCecrlTestSession(manager, candidat, language, testCategory) {
        const sessionRepo = manager.getRepository(Session_1.Session);
        const configRepo = manager.getRepository(Config_1.Config);
        const questionRepo = manager.getRepository(Question_1.Question);
        const sessionQuestionRepo = manager.getRepository(SessionQuestion_1.SessionQuestion);
        const activeSession = await sessionRepo.findOne({
            where: {
                candidat: { userId: candidat.userId },
                language,
                testCategory,
                status: SessionStatus_1.SessionStatus.IN_PROGRESS,
                completed: false,
            },
        });
        if (activeSession) {
            throw new HttpError_1.HttpError(409, `An active ${language} CECRL session already exists. Continue session ${activeSession.id}.`);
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
        SessionLifecycleService_1.sessionLifecycleService.applyLifecycle(session, config.duration);
        this.initializeSessionCecrlResult(session);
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
            id: session.id,
            language: session.language,
            testCategory: session.testCategory,
            completed: session.completed,
            status: session.status,
            startedAt: session.startedAt,
            expiresAt: session.expiresAt,
            CECRL_Score: session.CECRL_Score,
            CECRL_LEVEL: session.CECRL_LEVEL,
            createdAt: session.createdAt,
            updatedAt: session.updatedAt,
            config: {
                id: config.id,
                version: config.version,
                description: config.description,
                language: config.language,
                duration: config.duration,
            },
            configMain: null,
        };
    }
    // Start a test session
    async startTest(candidatId, language, testCategory, programId) {
        // MAIN_TEST calls an external AI service: it manages its own transaction AFTER the AI call.
        if (testCategory === TestCategory_1.TestCategory.MAIN_TEST) {
            return this.startMainTestSession(candidatId, language, testCategory, programId);
        }
        // CECRL: unchanged, everything in one transaction.
        return await data_source_1.AppDataSource.transaction(async (manager) => {
            const candidatRepo = manager.getRepository(Candidat_1.Candidat);
            const candidat = await candidatRepo.findOne({
                where: { user: { userId: candidatId } },
                relations: ["user"]
            });
            if (!candidat)
                throw new Error("Candidat not found");
            return this.startCecrlTestSession(manager, candidat, language, testCategory);
        });
    }
    async getCandidateProfile(userId) {
        const candidat = await data_source_1.AppDataSource.getRepository(Candidat_1.Candidat).findOne({
            where: { user: { userId } },
            relations: { user: true, sessions: true },
        });
        if (!candidat)
            throw new HttpError_1.HttpError(404, "Candidate profile not found");
        const sessions = await data_source_1.AppDataSource.getRepository(Session_1.Session).find({
            where: { candidat: { userId } },
            relations: { config: true, configMain: true },
            order: { createdAt: "DESC" },
        });
        return {
            userId: candidat.userId,
            user: {
                firstName: candidat.user.first_name,
                lastName: candidat.user.last_name,
                email: candidat.user.email,
                phone: candidat.user.phone || null,
            },
            educationLevel: candidat.educationLevel || null,
            interest: candidat.interest || null,
            CECRL_EN_LEVEL: candidat.CECRL_EN_LEVEL,
            CECRL_EN_SCORE: candidat.CECRL_EN_SCORE,
            CECRL_FR_LEVEL: candidat.CECRL_FR_LEVEL,
            CECRL_FR_SCORE: candidat.CECRL_FR_SCORE,
            AI_SCORE: candidat.AI_SCORE,
            JURY_SCORE: candidat.JURY_SCORE,
            FINAL_SCORE: candidat.FINAL_SCORE,
            CECRL_EN_COMPLETED: candidat.CECRL_EN_COMPLETED,
            CECRL_FR_COMPLETED: candidat.CECRL_FR_COMPLETED,
            MAIN_TEST_COMPLETED: candidat.MAIN_TEST_COMPLETED,
            CREATED_AT: candidat.CREATED_AT,
            UPDATED_AT: candidat.UPDATED_AT,
            sessions: sessions.map((session) => ({
                id: session.id,
                testCategory: session.testCategory,
                language: session.language,
                completed: session.completed,
                status: session.status,
                score: session.testCategory === TestCategory_1.TestCategory.CECRL
                    ? session.CECRL_Score
                    : session.CECRL_Score,
                level: session.testCategory === TestCategory_1.TestCategory.CECRL
                    ? session.CECRL_LEVEL
                    : null,
                createdAt: session.createdAt,
                updatedAt: session.updatedAt,
            })),
        };
    }
    async getTestsByCandidat(userId) {
        const sessionRepo = data_source_1.AppDataSource.getRepository(Session_1.Session);
        const sessions = await sessionRepo.find({
            where: { candidat: { userId } },
            relations: { config: true, configMain: true },
            order: { createdAt: "DESC" },
        });
        return sessions.map((session) => ({
            id: session.id,
            language: session.language,
            testCategory: session.testCategory,
            completed: session.completed,
            status: session.status,
            startedAt: session.startedAt,
            expiresAt: session.expiresAt,
            CECRL_Score: session.CECRL_Score,
            CECRL_LEVEL: session.CECRL_LEVEL,
            createdAt: session.createdAt,
            updatedAt: session.updatedAt,
            config: session.config
                ? {
                    id: session.config.id,
                    version: session.config.version,
                    language: session.config.language,
                    description: session.config.description,
                    duration: session.config.duration,
                }
                : null,
            configMain: session.configMain
                ? {
                    id: session.configMain.id,
                    version: session.configMain.version,
                    description: session.configMain.description,
                    duration: session.configMain.duration,
                }
                : null,
        }));
    }
    async getCecrlSessionForAction(sessionId, userId) {
        const session = await SessionLifecycleService_1.sessionLifecycleService.getOwnedSession(sessionId, userId);
        if (session.status === SessionStatus_1.SessionStatus.EXPIRED) {
            throw new HttpError_1.HttpError(410, "Session has expired");
        }
        if (session.status === SessionStatus_1.SessionStatus.ABANDONED) {
            throw new HttpError_1.HttpError(409, "Session was abandoned");
        }
        if (session.testCategory !== TestCategory_1.TestCategory.CECRL) {
            throw new Error("This action is only available for CECRL test sessions");
        }
        return session;
    }
    /**
     * Loads a session owned by the candidate and checks its category.
     * 404 when the session does not exist OR belongs to another candidate (existence is not disclosed).
     */
    async getOwnedSession(sessionId, userId, expected) {
        const session = await SessionLifecycleService_1.sessionLifecycleService.getOwnedSession(sessionId, userId);
        if (session.status === SessionStatus_1.SessionStatus.EXPIRED) {
            throw new HttpError_1.HttpError(410, "Session has expired");
        }
        if (session.testCategory !== expected) {
            const route = session.testCategory === TestCategory_1.TestCategory.MAIN_TEST ? "main-test" : "test_CECRL";
            throw new HttpError_1.HttpError(400, `Session ${sessionId} is a ${session.testCategory} session, not ${expected}. Use /AdmiSmart/${route}/sessions/${sessionId}/questions`);
        }
        return session;
    }
    /**
     * Questions assigned to the session (SessionQuestion), restricted to the expected category.
     * Answer keys are never returned: no isCorrect, no expectation.
     */
    async getSessionQuestions(sessionId, userId, category) {
        const session = await this.getOwnedSession(sessionId, userId, category);
        const sessionQuestions = await data_source_1.AppDataSource.getRepository(SessionQuestion_1.SessionQuestion).find({
            where: { session: { id: sessionId }, question: { questionCategory: category } },
            relations: ["question", "question.options", "SessionAnswers"],
            order: {
                order: "ASC",
                question: { options: { id: "ASC" } },
                SessionAnswers: { id: "DESC" },
            },
        });
        return {
            sessionId: session.id,
            testCategory: session.testCategory,
            language: session.language,
            completed: session.completed,
            status: session.status,
            startedAt: session.startedAt,
            expiresAt: session.expiresAt,
            questions: sessionQuestions.map((sq) => {
                const draft = sq.SessionAnswers?.[0];
                const candidateQuestion = toCandidateQuestion(sq.id, sq.order, sq.question, draft?.selectedOptionIds ?? [], draft?.textAnswer, session.configMain);
                if (category !== TestCategory_1.TestCategory.MAIN_TEST)
                    return candidateQuestion;
                return {
                    ...candidateQuestion,
                    hasRecording: Boolean(draft?.mediaUrl),
                    mediaType: draft?.mediaUrl ? draft.mediaType ?? null : null,
                    mediaDuration: draft?.mediaUrl ? draft.mediaDuration ?? null : null,
                    transcriptionStatus: draft?.mediaUrl ? draft.transcriptionStatus ?? null : null,
                    transcription: draft?.mediaUrl ? draft.transcription ?? null : null,
                    transcriptionPrecision: draft?.mediaUrl ? draft.transcriptionPrecision ?? null : null,
                };
            }),
        };
    }
    // CECRL questions of a session (GET /AdmiSmart/test_CECRL/sessions/:sessionId/questions)
    async getCecrlSessionQuestions(sessionId, userId) {
        return this.getSessionQuestions(sessionId, userId, TestCategory_1.TestCategory.CECRL);
    }
    // MAIN_TEST questions of a session (GET /AdmiSmart/main-test/sessions/:sessionId/questions)
    async getMainTestSessionQuestions(sessionId, userId) {
        return this.getSessionQuestions(sessionId, userId, TestCategory_1.TestCategory.MAIN_TEST);
    }
    // Legacy CECRL endpoint (GET /AdmiSmart/test_CECRL/questions/:sessionId), kept as-is for the current frontend.
    async getQuestions(sessionId, userId) {
        await this.getCecrlSessionForAction(sessionId, userId);
        const repo = data_source_1.AppDataSource.getRepository(SessionQuestion_1.SessionQuestion);
        const sessionQuestions = await repo.find({
            where: { session: { id: sessionId } },
            relations: ["question", "question.options", "SessionAnswers"],
            order: { order: "ASC" }
        });
        return sessionQuestions.map(({ id, sessionId: questionSessionId, order, question, SessionAnswers }) => ({
            id,
            sessionId: questionSessionId,
            order,
            selectedOptionIds: SessionAnswers?.[0]?.selectedOptionIds ?? [],
            textAnswer: SessionAnswers?.[0]?.textAnswer ?? null,
            question: {
                id: question.id,
                text: question.text,
                language: question.language,
                languageLevel: question.languageLevel,
                questionType: question.questionType,
                questionCategory: question.questionCategory,
                difficulty: question.difficulty,
                options: (question.options ?? []).map(({ id: optionId, text }) => ({
                    id: optionId,
                    text,
                })),
            },
        }));
    }
    async getSessionStatus(sessionId, userId) {
        const session = await SessionLifecycleService_1.sessionLifecycleService.getOwnedSession(sessionId, userId);
        return {
            sessionId: session.id,
            status: session.status,
            completed: session.completed,
            startedAt: session.startedAt,
            expiresAt: session.expiresAt,
            testCategory: session.testCategory,
        };
    }
    async saveSessionProgress(sessionId, userId, answers) {
        return SessionLifecycleService_1.sessionLifecycleService.saveProgress(sessionId, userId, answers);
    }
    async abandonSession(sessionId, userId, answers = []) {
        return SessionLifecycleService_1.sessionLifecycleService.abandon(sessionId, userId, answers);
    }
    async completeMainTestSession(sessionId, userId) {
        return data_source_1.AppDataSource.transaction(async (manager) => {
            const session = await SessionLifecycleService_1.sessionLifecycleService.getOwnedSession(sessionId, userId, manager);
            if (session.testCategory !== TestCategory_1.TestCategory.MAIN_TEST) {
                throw new HttpError_1.HttpError(400, "This action is only available for MAIN_TEST sessions");
            }
            if (session.status === SessionStatus_1.SessionStatus.EXPIRED)
                throw new HttpError_1.HttpError(410, "Session has expired");
            if (session.status !== SessionStatus_1.SessionStatus.IN_PROGRESS || session.completed) {
                throw new HttpError_1.HttpError(409, `Session is ${session.status.toLowerCase()}`);
            }
            const sessionQuestions = await manager.getRepository(SessionQuestion_1.SessionQuestion).find({
                where: { session: { id: sessionId } },
                relations: ["question", "SessionAnswers"],
                order: { order: "ASC", SessionAnswers: { id: "DESC" } },
            });
            if (sessionQuestions.length === 0)
                throw new HttpError_1.HttpError(409, "This assessment has no questions");
            for (const item of sessionQuestions) {
                const answer = item.SessionAnswers?.[0];
                let isAnswered;
                if (item.question.questionType === QuestionType_1.QuestionType.MEDIA) {
                    const mimeInfo = answer?.mimeType ? (0, candidateAnswerMediaStorage_1.getMediaMimeInfo)(answer.mimeType) : null;
                    const mediaPath = answer?.mediaUrl ? (0, candidateAnswerMediaStorage_1.getCandidateMediaFilePath)(session.id, answer.mediaUrl) : null;
                    let fileExists = false;
                    if (mediaPath && mimeInfo && mimeInfo.mediaType === answer?.mediaType) {
                        try {
                            const file = await (0, promises_1.stat)(mediaPath);
                            fileExists = file.isFile() && file.size > 0;
                        }
                        catch {
                            fileExists = false;
                        }
                    }
                    const minDuration = session.configMain?.minDurationSeconds ?? item.question.minDurationSeconds ?? 0;
                    const maxDuration = session.configMain?.maxDurationSeconds ?? item.question.maxDurationSeconds ?? 3600;
                    const expectedMediaType = session.configMain?.mediaType ?? item.question.recordingMode;
                    isAnswered = Boolean(fileExists
                        && answer?.mediaDuration !== null
                        && answer?.mediaDuration !== undefined
                        && answer.mediaDuration >= minDuration
                        && answer.mediaDuration <= maxDuration
                        && (!expectedMediaType || answer.mediaType === expectedMediaType));
                }
                else {
                    isAnswered = item.question.questionType === QuestionType_1.QuestionType.QCM
                        ? Boolean(answer?.selectedOptionIds?.length)
                        : Boolean(answer?.textAnswer?.trim());
                }
                if (!isAnswered) {
                    throw new HttpError_1.HttpError(409, `Question ${item.order} has not been answered`);
                }
            }
            session.status = SessionStatus_1.SessionStatus.COMPLETED;
            session.completed = true;
            await manager.getRepository(Session_1.Session).save(session);
            return { sessionId: session.id, completed: true, status: session.status };
        });
    }
    // Submit all answers at once
    async submitTest(sessionId, answers, userId) {
        const sessionRepo = data_source_1.AppDataSource.getRepository(Session_1.Session);
        const sessionQuestionRepo = data_source_1.AppDataSource.getRepository(SessionQuestion_1.SessionQuestion);
        const answerRepo = data_source_1.AppDataSource.getRepository(CandidateAnswer_1.CandidateAnswer);
        const session = await SessionLifecycleService_1.sessionLifecycleService.getOwnedSession(sessionId, userId);
        if (session.testCategory !== TestCategory_1.TestCategory.CECRL) {
            throw new HttpError_1.HttpError(400, "This action is only available for CECRL test sessions");
        }
        if (session.status === SessionStatus_1.SessionStatus.COMPLETED || session.completed) {
            throw new HttpError_1.HttpError(409, "Test is already completed");
        }
        if (session.status === SessionStatus_1.SessionStatus.ABANDONED) {
            throw new HttpError_1.HttpError(409, "Test was abandoned");
        }
        if (session.status === SessionStatus_1.SessionStatus.EXPIRED) {
            throw new HttpError_1.HttpError(410, "Test has expired");
        }
        if (!session.config) {
            throw new Error("CECRL config is required for evaluation");
        }
        // Load session questions
        const sessionQuestions = await sessionQuestionRepo.find({
            where: { session: { id: sessionId } },
            relations: ["question", "question.options"]
        });
        const questionMap = new Map(sessionQuestions.map((item) => [item.question.id, item]));
        const submittedQuestionIds = new Set();
        const candidateAnswers = answers.map((answer) => {
            if (!answer ||
                !Number.isInteger(answer.questionId) ||
                !Array.isArray(answer.selectedOptionsIds) ||
                answer.selectedOptionsIds.length === 0) {
                throw new Error("Each question needs at least one selected option");
            }
            if (submittedQuestionIds.has(answer.questionId)) {
                throw new Error(`Question ${answer.questionId} was answered more than once`);
            }
            const sessionQuestion = questionMap.get(answer.questionId);
            if (!sessionQuestion) {
                throw new Error(`Question ${answer.questionId} not in session`);
            }
            const validOptionIds = new Set((sessionQuestion.question.options ?? []).map((option) => option.id));
            const selectedOptionIds = answer.selectedOptionsIds;
            if (selectedOptionIds.some((optionId) => !Number.isInteger(optionId) || !validOptionIds.has(optionId)) ||
                new Set(selectedOptionIds).size !== selectedOptionIds.length) {
                throw new Error(`Question ${answer.questionId} contains invalid option IDs`);
            }
            submittedQuestionIds.add(answer.questionId);
            return answerRepo.create({ sessionQuestion, selectedOptionIds });
        });
        if (submittedQuestionIds.size !== sessionQuestions.length) {
            throw new Error("Answer every question before submitting");
        }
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
        session.status = SessionStatus_1.SessionStatus.COMPLETED;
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
            status: session.status,
            startedAt: session.startedAt,
            expiresAt: session.expiresAt,
            CECRL_Score: session.CECRL_Score,
            CECRL_LEVEL: session.CECRL_LEVEL,
            ...result,
        };
    }
}
exports.TestService = TestService;
