import { MainTestQuestionEvaluation, SessionProgramSnapshot } from "../../entity/Session";
import { CandidateAnswer } from "../../entity/CandidateAnswer";
import { SessionQuestion } from "../../entity/SessionQuestion";
import { Language } from "../../enums/Language";
import { PythonTextEvaluationContext, evaluateWithPythonTextService } from "./PythonTextEvaluationClient";

export class WritingEvaluationService {
  evaluate(
    sessionQuestion: SessionQuestion,
    answer: CandidateAnswer,
    language: Language | null,
    programSnapshot: SessionProgramSnapshot,
    criterionIds: number[],
  ): Promise<MainTestQuestionEvaluation> {
    const context: PythonTextEvaluationContext = {
      sessionQuestion,
      answer,
      language,
      programSnapshot,
      criterionIds,
    };
    return evaluateWithPythonTextService(context, "WRITING");
  }
}

export const writingEvaluationService = new WritingEvaluationService();