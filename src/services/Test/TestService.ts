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
import { mainQuestionGenerationService } from "../MainQuestionGenerationService";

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

  private async startMainTestSession(
    manager: any,
    candidat: Candidat,
    language: Language,
    testCategory: TestCategory,
    programId?: number
  ) {
    // TODO: implement MAIN_TEST logic here
    // The CECRL-specific logic has been isolated below; this branch is intentionally kept for your custom MAIN_TEST flow.
    if (!programId) {
      throw new Error("Program id is required for MAIN_TEST");
    }
    if (!language) {
      throw new Error("Language is required for MAIN_TEST");
    }


    const sessionRepo = manager.getRepository(Session);
    const programRepo = manager.getRepository(Program);
    const configMainRepo = manager.getRepository(ConfigMain);

    const config = await configMainRepo.findOne({
      where: { isActive: true }
    });
    if (!config) throw new Error("Config not found for MAIN_TEST ");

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
      dimensions: (program.programDimensions ?? []).map((pd: any) => ({
        id: pd.dimensionId ?? pd.dimension?.id,
        name: pd.dimension?.name ?? null,
        weight: Number(pd.dimensionWeight ?? 0),
        description: pd.dimension?.description ?? null,
        criteria: (pd.criteria ?? []).map((pc: any) => ({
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
      const aiQuestions = await mainQuestionGenerationService.generateMainTestQuestions({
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
          dimensions: (program.programDimensions ?? []).map((pd: any) => ({
            id: pd.dimensionId ?? pd.dimension?.id,
            name: pd.dimension?.name ?? undefined,
            weight: Number(pd.dimensionWeight ?? 0),
            description: pd.dimension?.description ?? undefined,
            criteria: (pd.criteria ?? []).map((pc: any) => ({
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
    } catch (error: any) {
      console.warn("Main test AI generation failed, continuing without AI-generated questions:", error.message);
    }

    return {
      ...session,
      programSnapshot,
    };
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
      ...session,
      languageSessionQuestions: sessionQuestions
    };
  }

  // Start a test session
  async startTest(candidatId: number, language: Language, testCategory: TestCategory, programId?: number) {
    return await AppDataSource.transaction(async (manager) => {
      const candidatRepo = manager.getRepository(Candidat);

      const candidat = await candidatRepo.findOne({
        where: { user: { userId: candidatId } },
        relations: ["user"]
      });
      if (!candidat) throw new Error("Candidat not found");

      if (testCategory === TestCategory.MAIN_TEST) {
        return this.startMainTestSession(manager, candidat, language, testCategory, programId);
      }

      return this.startCecrlTestSession(manager, candidat, language, testCategory);
    });
  }

  private async getCecrlSessionForAction(sessionId: number) {
    const sessionRepo = AppDataSource.getRepository(Session);
    const session = await sessionRepo.findOne({
      where: { id: sessionId },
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

  // Get questions for a session
  async getQuestions(sessionId: number) {
    await this.getCecrlSessionForAction(sessionId);

    const repo = AppDataSource.getRepository(SessionQuestion);
    return repo.find({
      where: { session: { id: sessionId } },
      relations: ["question", "question.options"],
      order: { order: "ASC" }
    });
  }

  // Submit all answers at once
  async submitTest(sessionId: number, answers: { questionId: number, selectedOptionsIds: number[] }[]) {
    const sessionRepo = AppDataSource.getRepository(Session);
    const sessionQuestionRepo = AppDataSource.getRepository(SessionQuestion);
    const answerRepo = AppDataSource.getRepository(CandidateAnswer);

    const session = await this.getCecrlSessionForAction(sessionId);
    if (session.completed) throw new Error("Test already submitted");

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
      console.log(
        "SessionQuestion:",
        sq.id,
        "Session:",
        sq.session?.id,
        "Question:",
        sq.question?.id
      );
    });

    const sqMap = new Map(sessionQuestions.map(sq => [sq.question.id, sq.question.options]));

    // Create CandidateAnswer entities
    const candidateAnswers = answers.map(a => {
      const sq = sqMap.get(a.questionId);
      if (!sq) throw new Error(`Question ${a.questionId} not in session`);

      const sessionQuestion = sessionQuestions.find(sq => sq.question.id === a.questionId);

      return answerRepo.create({ sessionQuestion: sessionQuestion, selectedOptionIds: a.selectedOptionsIds as number[] });
    });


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