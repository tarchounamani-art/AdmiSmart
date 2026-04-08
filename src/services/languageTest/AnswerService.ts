import { AppDataSource } from "../../data-source";
import { CandidateAnswer } from "../../entity/CandidateAnswer";
import { SessionQuestion } from "../../entity/SessionQuestion";





export class AnswerService {

  async submitAnswer(
    sessionQuestionId: number,
    selectedOptionIds?: number[],  // ✅ Array not single ID
    text?: string
  ) {
   
 const repo = AppDataSource.getRepository(CandidateAnswer);
 const sessionQuestionRepo = AppDataSource.getRepository(SessionQuestion);
    // ✅ Validate session question exists
    const sessionQuestion = await sessionQuestionRepo.findOne({
      where: { id: sessionQuestionId }
    });

    if (!sessionQuestion) throw new Error("Session question not found");

    const answer = new CandidateAnswer();
    answer.sessionQuestion = sessionQuestion;
    answer.selectedOptionIds = selectedOptionIds ?? [];  // ✅ Array of numbers, never null
    answer.textAnswer = text;

    await repo.save(answer);

    return { success: true };
  }
}

