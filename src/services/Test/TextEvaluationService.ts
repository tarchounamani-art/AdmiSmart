import { MainTestQuestionEvaluation, SessionProgramSnapshot } from "../../entity/Session";
import { SessionQuestion } from "../../entity/SessionQuestion";
import { CandidateAnswer } from "../../entity/CandidateAnswer";
import { Language } from "../../enums/Language";
import { PythonTextEvaluationContext, evaluateWithPythonTextService } from "./PythonTextEvaluationClient";

export class TextEvaluationService {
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
    return evaluateWithPythonTextService(context, "QROC");
  }
}

export const textEvaluationService = new TextEvaluationService();