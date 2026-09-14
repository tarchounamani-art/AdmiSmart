import { AppDataSource } from "../../data-source";
import { In } from "typeorm";
import { Session } from "../../entity/Session";
import { SessionQuestion } from "../../entity/SessionQuestion";
import { CandidateAnswer } from "../../entity/CandidateAnswer";
import { Question } from "../../entity/Question";
import { Config } from "../../entity/Config";
import { Candidat } from "../../entity/Candidat";
import { Language } from "../../enums/Language";
// import { EvaluationService } from "./EvaluationService";
//import { Level } from "../../enums/Level";
import { QuestionType } from "../../enums/QuestionType";
import { EvaluationService } from "./EvaluationService";
import { TestCategory } from "../../enums/TestCategory";

export class TestService {

  // Start a test session
  async startTest(candidatId: number, language: Language, testCategory: TestCategory) {
    return await AppDataSource.transaction(async (manager) => {
      const sessionRepo = manager.getRepository(Session);
      const candidatRepo = manager.getRepository(Candidat);
      const configRepo = manager.getRepository(Config);
      const questionRepo = manager.getRepository(Question);
      const sessionQuestionRepo = manager.getRepository(SessionQuestion);

      const candidat = await candidatRepo.findOne({
        where: { user: { userId: candidatId } },
        relations: ["user"]
      });
      if (!candidat) throw new Error("Candidat not found");

      const config = await configRepo.findOne({
        where: { language, testCategory, isActive: true }
      });
      if (!config) throw new Error("Config not found");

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
        const allQuestions: Question[] = [];
        for (const [level, count] of Object.entries(config.questionsPerLevel)) {

          // First select random question ids to avoid DISTINCT + ORDER BY issues
          const rawIds = await questionRepo.createQueryBuilder('question')
            .select('question.id', 'id')
            .where('question.language = :language', { language })
            .andWhere('question.languageLevel = :level', { level })
            .andWhere('question.questionCategory = :category', { category: config.testCategory })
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

        // Shuffle questions
        allQuestions.sort(() => Math.random() - 0.5);

        // Insert session questions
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

      else {

        // const allQuestions: Question[] = [];
        // for (const [level, count] of Object.entries(config.questionsPerDifficulty)) {



        // }

      }



    });
  }

  // Get questions for a session
  async getQuestions(sessionId: number) {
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

    const session = await sessionRepo.findOne({
      where: { id: sessionId },
      relations: ["config", "candidat"]
    });
    if (!session) throw new Error("Session not found");
    if (session.completed) throw new Error("Test already submitted");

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

    return result;

  }

}