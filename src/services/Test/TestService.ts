import { AppDataSource } from "../../data-source";
import { Session } from "../../entity/Session";
import { SessionQuestion } from "../../entity/SessionQuestion";
import { CandidateAnswer } from "../../entity/CandidateAnswer";
import { Question } from "../../entity/Question";
import { Config } from "../../entity/Config";
import { Program } from "../../entity/Program";
import { Candidat } from "../../entity/Candidat";
import { Language } from "../../enums/Language";
// import { EvaluationService } from "./EvaluationService";
//import { Level } from "../../enums/Level";
import { QuestionType } from "../../enums/QuestionType";
import { EvaluationService } from "./EvaluationService";
import { TestCategory } from "../../enums/TestCategory";
import { In } from "typeorm";
import { ConfigMain } from "../../entity/ConfigMain";
import { mainQuestionGenerationService, GeneratedQuestion } from "../MainQuestionGenerationService";
import { aiQuestionPersistenceService } from "../AiQuestionPersistenceService";
import { programSnapshotService } from "../ProgramSnapshotService";
import { HttpError } from "../../utils/HttpError";

/** Languages in which a MAIN_TEST can be generated. */
const MAIN_TEST_LANGUAGES: Language[] = [Language.EN, Language.FR];

/** Trimmed candidate profile value, or undefined when blank (whitespace collapsed, length capped). */
function profileText(value: string | null | undefined, maxLength: number): string | undefined {
  const text = (value ?? "").replace(/\s+/g, " ").trim().slice(0, maxLength);
  return text || undefined;
}

/** Question as sent to the candidate during an active test: no isCorrect, no expectation. */
function toCandidateQuestion(sessionQuestionId: number, order: number, question: Question) {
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
    minLength: question.minLength,
    maxLength: question.maxLength,
    options: (question.options ?? []).map(({ id, text }) => ({ id, text })),
  };
}

/** Maps a failure of the existing AI HTTP integration to an HTTP status (the integration itself is unchanged). */
function toAiServiceHttpError(error: any): HttpError {
  const message: string = error?.message ?? "unknown error";
  if (/timed out/i.test(message)) {
    return new HttpError(504, `The AI question service did not answer in time: ${message}`);
  }
  if (/fetch failed|ECONNREFUSED|ENOTFOUND|EAI_AGAIN|socket|network/i.test(message)) {
    return new HttpError(503, "The AI question service is unavailable. Please try again later.");
  }
  // Google Gemini overloaded / rate-limited (the AI service already retried and tried its fallback model).
  if (/overloaded|high demand|UNAVAILABLE|RESOURCE_EXHAUSTED|\b(429|503)\b/i.test(message)) {
    return new HttpError(503, "The AI provider (Google Gemini) is temporarily overloaded. Please try again in a few minutes.");
  }
  return new HttpError(502, `The AI question service failed to generate the test: ${message}`);
}

export class TestService {

  private syncSessionCecrlFromCandidate(session: Session, candidat: Candidat, language: Language) {
    if (language === Language.EN) {
      session.CECRL_Score = candidat.CECRL_EN_SCORE ?? null;
      session.CECRL_LEVEL = candidat.CECRL_EN_LEVEL ?? null;
      return;
    }

    if (language === Language.FR) {
      session.CECRL_Score = candidat.CECRL_FR_SCORE ?? null;
      session.CECRL_LEVEL = candidat.CECRL_FR_LEVEL ?? null;
    }
  }

  /**
   * MAIN_TEST start, in this order:
   *  1. validate candidate, program and active config (no DB write)
   *  2. call the Python AI service (external HTTP call, cannot be rolled back -> done BEFORE any write)
   *  3. validate the generated questions
   *  4. ONE transaction: save questions + QCM options, create the session, link questions to the session.
   * Any failure -> HttpError and nothing is left in the database (no session, no orphan question).
   */
  private async startMainTestSession(
    candidatUserId: number,
    language: Language,
    testCategory: TestCategory,
    programId?: number
  ) {
    if (!programId) {
      throw new HttpError(400, "Program id is required for MAIN_TEST");
    }
    if (!language) {
      throw new HttpError(400, "Language is required for MAIN_TEST");
    }
    if (!MAIN_TEST_LANGUAGES.includes(language)) {
      throw new HttpError(400, `MAIN_TEST is available in ${MAIN_TEST_LANGUAGES.join(" or ")} only (received '${language}')`);
    }

    const candidat = await AppDataSource.getRepository(Candidat).findOne({
      where: { user: { userId: candidatUserId } },
      relations: ["user"],
    });
    if (!candidat) throw new HttpError(404, "Candidat not found");

    const config = await AppDataSource.getRepository(ConfigMain).findOne({ where: { isActive: true } });
    if (!config) throw new HttpError(409, "No active MAIN_TEST configuration");

    const questionsPerType = config.questionsPerType ?? { QCM: 0, QROC: 0, WRITING: 0 };
    if (Object.values(questionsPerType).reduce((sum, n) => sum + Number(n ?? 0), 0) <= 0) {
      throw new HttpError(409, "The active MAIN_TEST configuration does not request any question");
    }

    // Full program configuration from PostgreSQL. This exact object is sent to the AI service,
    // stored on the session (programSnapshot, JSONB) and returned: evaluation will use it, never the live tables.
    const programSnapshot = await programSnapshotService.buildProgramSnapshot(programId);
    programSnapshotService.assertUsableForGeneration(programSnapshot);

    // 2. External AI call - nothing has been written yet.
    let generatedQuestions: GeneratedQuestion[];
    try {
      generatedQuestions = await mainQuestionGenerationService.generateMainTestQuestions({
        language,
        // Personalization from the candidate profile (blank values are not sent: the AI then uses neutral defaults).
        educationalLevel: profileText(candidat.educationLevel, 100),
        interest: profileText(candidat.interest, 300),
        duration: config.duration,
        questionsPerType,
        programSnapshot,
      });
    } catch (error: any) {
      throw toAiServiceHttpError(error);
    }

    // 3. Validate the AI response before any write.
    try {
      aiQuestionPersistenceService.validate(generatedQuestions, questionsPerType);
    } catch (error: any) {
      throw new HttpError(502, `The AI service returned invalid questions: ${error.message}`);
    }

    // 4. Single transaction: questions + options + session + links. Any failure rolls everything back.
    try {
      return await AppDataSource.transaction(async (manager) => {
        const questions = await aiQuestionPersistenceService.saveGeneratedQuestions(manager, {
          questions: generatedQuestions,
          language,
          program: { id: programSnapshot.id } as Program,
        });

        const sessionRepo = manager.getRepository(Session);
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

        const links = await aiQuestionPersistenceService.attachToSession(manager, session.id, questions);

        return {
          sessionId: session.id,
          id: session.id,
          testCategory: session.testCategory,
          language: session.language,
          completed: session.completed,
          createdAt: session.createdAt,
          configMain: { id: config.id, version: config.version, duration: config.duration },
          programId: programSnapshot.id,
          programSnapshot: session.programSnapshot,
          questions: links.map((link, index) => toCandidateQuestion(link.id, link.order, questions[index])),
        };
      });
    } catch (error: any) {
      console.error("MAIN_TEST persistence failed, transaction rolled back:", error.message);
      throw new HttpError(500, "Could not save the generated test. Nothing was saved, please try again.");
    }
  }

  private async startCecrlTestSession(
    manager: any,
    candidat: Candidat,
    language: Language,
    testCategory: TestCategory
  ) {
    const sessionRepo = manager.getRepository(Session);
    const configRepo = manager.getRepository(Config);
    const questionRepo = manager.getRepository(Question);
    const sessionQuestionRepo = manager.getRepository(SessionQuestion);

    if (language === Language.EN && candidat.CECRL_EN_COMPLETED) {
      throw new Error("Candidate has already completed the English CECRL test");
    }

    if (language === Language.FR && candidat.CECRL_FR_COMPLETED) {
      throw new Error("Candidate has already completed the French CECRL test");
    }

    const config = await configRepo.findOne({
      where: { language, isActive: true }
    });
    if (!config) throw new Error("Config not found");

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

    const allQuestions: Question[] = [];
    for (const [level, count] of Object.entries(config.questionsPerLevel)) {
      const rawIds = await questionRepo.createQueryBuilder('question')
        .select('question.id', 'id')
        .where('question.language = :language', { language })
        .andWhere('question.languageLevel = :level', { level })
        .andWhere('question.questionCategory = :category', { category: session.testCategory })
        .andWhere('question.questionType = :qtype', { qtype: QuestionType.QCM })
        .orderBy('RANDOM()')
        .take(Number(count))
        .getRawMany();

      const ids = rawIds.map((r: any) => r.id);
      if (ids.length < Number(count)) {
        throw new Error(`Not enough questions for level ${level}`);
      }

      const questions = await questionRepo.find({
        where: { id: In(ids) },
        relations: ['options']
      });

      allQuestions.push(...questions);
    }

    if (allQuestions.length === 0) {
      throw new Error("No questions found");
    }

    allQuestions.sort(() => Math.random() - 0.5);

    const sessionQuestions = allQuestions.map((q, index) =>
      sessionQuestionRepo.create({
        sessionId: session.id,
        question: q,
        order: index + 1
      })
    );

    await sessionQuestionRepo.save(sessionQuestions);

    return {
      id: session.id,
      language: session.language,
      testCategory: session.testCategory,
      completed: session.completed,
      CECRL_Score: session.CECRL_Score,
      CECRL_LEVEL: session.CECRL_LEVEL,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
      config: {
        id: config.id,
        version: config.version,
        description: config.description,
        language: config.language,
      },
      configMain: null,
    };
  }

  // Start a test session
  async startTest(candidatId: number, language: Language, testCategory: TestCategory, programId?: number) {
    // MAIN_TEST calls an external AI service: it manages its own transaction AFTER the AI call.
    if (testCategory === TestCategory.MAIN_TEST) {
      return this.startMainTestSession(candidatId, language, testCategory, programId);
    }

    // CECRL: unchanged, everything in one transaction.
    return await AppDataSource.transaction(async (manager) => {
      const candidatRepo = manager.getRepository(Candidat);

      const candidat = await candidatRepo.findOne({
        where: { user: { userId: candidatId } },
        relations: ["user"]
      });
      if (!candidat) throw new Error("Candidat not found");

      return this.startCecrlTestSession(manager, candidat, language, testCategory);
    });
  }

  async getTestsByCandidat(userId: number) {
    const sessionRepo = AppDataSource.getRepository(Session);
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
          }
        : null,
      configMain: session.configMain
        ? {
            id: session.configMain.id,
            version: session.configMain.version,
            description: session.configMain.description,
          }
        : null,
    }));
  }

  private async getCecrlSessionForAction(sessionId: number, userId: number) {
    const sessionRepo = AppDataSource.getRepository(Session);
    const session = await sessionRepo.findOne({
      where: { id: sessionId, candidat: { userId } },
      relations: ["config", "candidat"]
    });

    if (!session) {
      throw new Error("Session not found");
    }

    if (session.testCategory !== TestCategory.CECRL) {
      throw new Error("This action is only available for CECRL test sessions");
    }

    return session;
  }

  /**
   * Loads a session owned by the candidate and checks its category.
   * 404 when the session does not exist OR belongs to another candidate (existence is not disclosed).
   */
  private async getOwnedSession(sessionId: number, userId: number, expected: TestCategory) {
    if (!Number.isInteger(sessionId) || sessionId <= 0) {
      throw new HttpError(400, "Invalid session id");
    }

    const session = await AppDataSource.getRepository(Session).findOne({
      where: { id: sessionId, candidat: { userId } },
      relations: ["candidat"],
    });
    if (!session) {
      throw new HttpError(404, "Session not found");
    }
    if (session.testCategory !== expected) {
      const route = session.testCategory === TestCategory.MAIN_TEST ? "main-test" : "test_CECRL";
      throw new HttpError(
        400,
        `Session ${sessionId} is a ${session.testCategory} session, not ${expected}. Use /AdmiSmart/${route}/sessions/${sessionId}/questions`
      );
    }
    return session;
  }

  /**
   * Questions assigned to the session (SessionQuestion), restricted to the expected category.
   * Answer keys are never returned: no isCorrect, no expectation.
   */
  private async getSessionQuestions(sessionId: number, userId: number, category: TestCategory) {
    const session = await this.getOwnedSession(sessionId, userId, category);

    const sessionQuestions = await AppDataSource.getRepository(SessionQuestion).find({
      where: { session: { id: sessionId }, question: { questionCategory: category } },
      relations: ["question", "question.options"],
      order: { order: "ASC", question: { options: { id: "ASC" } } },
    });

    return {
      sessionId: session.id,
      testCategory: session.testCategory,
      language: session.language,
      completed: session.completed,
      questions: sessionQuestions.map((sq) => toCandidateQuestion(sq.id, sq.order, sq.question)),
    };
  }

  // CECRL questions of a session (GET /AdmiSmart/test_CECRL/sessions/:sessionId/questions)
  async getCecrlSessionQuestions(sessionId: number, userId: number) {
    return this.getSessionQuestions(sessionId, userId, TestCategory.CECRL);
  }

  // MAIN_TEST questions of a session (GET /AdmiSmart/main-test/sessions/:sessionId/questions)
  async getMainTestSessionQuestions(sessionId: number, userId: number) {
    return this.getSessionQuestions(sessionId, userId, TestCategory.MAIN_TEST);
  }

  // Legacy CECRL endpoint (GET /AdmiSmart/test_CECRL/questions/:sessionId), kept as-is for the current frontend.
  async getQuestions(sessionId: number, userId: number) {
    await this.getCecrlSessionForAction(sessionId, userId);

    const repo = AppDataSource.getRepository(SessionQuestion);
    const sessionQuestions = await repo.find({
      where: { session: { id: sessionId } },
      relations: ["question", "question.options"],
      order: { order: "ASC" }
    });

    return sessionQuestions.map(({ id, sessionId: questionSessionId, order, question }) => ({
      id,
      sessionId: questionSessionId,
      order,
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

  // Submit all answers at once
  async submitTest(
    sessionId: number,
    answers: { questionId: number; selectedOptionsIds: number[] }[],
    userId: number,
  ) {
    const sessionRepo = AppDataSource.getRepository(Session);
    const sessionQuestionRepo = AppDataSource.getRepository(SessionQuestion);
    const answerRepo = AppDataSource.getRepository(CandidateAnswer);

    const session = await this.getCecrlSessionForAction(sessionId, userId);
    if (session.completed) throw new Error("Test already submitted");

    if (!session.config) {
      throw new Error("CECRL config is required for evaluation");
    }

    // Load session questions
    const sessionQuestions = await sessionQuestionRepo.find({
      where: { session: { id: sessionId } },
      relations: ["question", "question.options"]
    });

    const questionMap = new Map(sessionQuestions.map((item) => [item.question.id, item]));
    const submittedQuestionIds = new Set<number>();
    const candidateAnswers = answers.map((answer) => {
      if (
        !answer ||
        !Number.isInteger(answer.questionId) ||
        !Array.isArray(answer.selectedOptionsIds) ||
        answer.selectedOptionsIds.length === 0
      ) {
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
      if (
        selectedOptionIds.some((optionId) => !Number.isInteger(optionId) || !validOptionIds.has(optionId)) ||
        new Set(selectedOptionIds).size !== selectedOptionIds.length
      ) {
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
    const evaluationService = new EvaluationService();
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
      const correctIds = (question?.options ?? []).filter((o: any) => o.isCorrect === true).map((o: any) => o.id).sort();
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
      const candidatRepo = AppDataSource.getRepository(Candidat);
      const candidat = await candidatRepo.findOne({ where: { userId: session.candidat.userId } });
      if (candidat) {
        if (session.language === Language.EN) {
          candidat.CECRL_EN_SCORE = result.globalPercentage;
          candidat.CECRL_EN_LEVEL = result.finalLevel ?? null;
          candidat.CECRL_EN_COMPLETED = true;
        } else if (session.language === Language.FR) {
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