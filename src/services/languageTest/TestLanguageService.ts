import { AppDataSource } from "../../data-source";
import { Session } from "../../entity/Session";
import { SessionQuestion } from "../../entity/SessionQuestion";
import { CandidateAnswer } from "../../entity/CandidateAnswer";
import { Question } from "../../entity/Question";
import { TestLanguageConfig } from "../../entity/TestLanguageConfig";
import { Candidat } from "../../entity/Candidat";
import { Language } from "../../enums/Language";
// import { EvaluationService } from "./EvaluationService";
import { Level } from "../../enums/Level";
import { QuestionType } from "../../enums/QuestionType";
import { EvaluationService } from "./EvaluationService";

export class TestLanguageService {

  // Start a test session
  async startTest(candidatId: number, language: Language) {
    return await AppDataSource.transaction(async (manager) => {
      const sessionRepo = manager.getRepository(Session);
      const candidatRepo = manager.getRepository(Candidat);
      const configRepo = manager.getRepository(TestLanguageConfig);
      const questionRepo = manager.getRepository(Question);
      const sessionQuestionRepo = manager.getRepository(SessionQuestion);

      const candidat = await candidatRepo.findOne({
        where: { user: { userId: candidatId } },
        relations: ["user"]
      });
      if (!candidat) throw new Error("Candidat not found");

      const config = await configRepo.findOne({
        where: { language, isActive: true }
      });
      if (!config) throw new Error("Config not found");

      // Create session
      const session = sessionRepo.create({
        candidat,
        config,
        completed: false
      });
      await sessionRepo.save(session);

      // Fetch questions per level
      const allQuestions: Question[] = [];
      for (const [level, count] of Object.entries(config.questionsPerLevel)) {
        // const questions = await questionRepo
        //  .createQueryBuilder("q")
        //  .where("q.language = :language", { language })
        //  .andWhere("q.languageLevel = :level", { level })
        //  .orderBy("RANDOM()")
        // .limit(count)
        //  .getMany();


        const questions = await questionRepo.find({
          where: { language, languageLevel: level as Level, questionType : QuestionType.QCM},
          take: count,
          relations: ["options"]
        });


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
      const sessionQuestions = allQuestions.map((q, index) =>
        sessionQuestionRepo.create({
          languageSessionId: session.id,
          question: q,
          order: index + 1
        })
      );
      await sessionQuestionRepo.save(sessionQuestions);

      return {
        ...session,
        languageSessionQuestions: sessionQuestions
      };
    });
  }

  // Get questions for a session
  async getQuestions(sessionId: number) {
    const repo = AppDataSource.getRepository(SessionQuestion);
    return repo.find({
      where: { languageSession: { id: sessionId } },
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
      relations: ["config"]
    });
    if (!session) throw new Error("Session not found");
    if (session.completed) throw new Error("Test already submitted");

    // Load session questions
    const sessionQuestions = await sessionQuestionRepo.find({
      where: { languageSession: { id: sessionId } },
      relations: ["question", "question.options"]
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

    // Save session result
    session.completed = true;
    session.CECRL_Score = result.globalPercentage;
    session.CECRL_LEVEL = result.finalLevel ?? null;
    await sessionRepo.save(session);

    return result;

}

}