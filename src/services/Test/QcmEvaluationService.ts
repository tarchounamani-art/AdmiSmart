import { CandidateAnswer } from "../../entity/CandidateAnswer";
import { MainTestCriterionEvaluation, MainTestQuestionEvaluation, SessionProgramSnapshot } from "../../entity/Session";
import { SessionQuestion } from "../../entity/SessionQuestion";
import { MainTestEvaluationStatus } from "../../enums/MainTestEvaluationStatus";
import { QuestionType } from "../../enums/QuestionType";

export class QcmEvaluationService {
  evaluate(
    sessionQuestion: SessionQuestion,
    answer: CandidateAnswer,
    programSnapshot: SessionProgramSnapshot,
    criterionIds: number[],
  ): MainTestQuestionEvaluation {
    const options = sessionQuestion.question.options ?? [];
    const correctOptions = options.filter((option) => option.isCorrect);
    const incorrectOptions = options.filter((option) => !option.isCorrect);
    const selectedIds = new Set(answer.selectedOptionIds ?? []);
    const correctSelected = correctOptions.filter((option) => selectedIds.has(option.id)).length;
    const incorrectSelected = incorrectOptions.filter((option) => selectedIds.has(option.id)).length;
    const correctRatio = correctOptions.length > 0 ? correctSelected / correctOptions.length : 0;
    const incorrectRatio = incorrectOptions.length > 0 ? incorrectSelected / incorrectOptions.length : 0;
    const score = Math.round(Math.max(0, correctRatio - incorrectRatio) * 100);
    const evidence = options.filter((option) => selectedIds.has(option.id)).map((option) => option.text);
    const feedback = score === 100
      ? "All expected options were selected without selecting an incorrect option."
      : "The selected options did not match all expected answers.";
    const snapshotCriteria = new Map(
      programSnapshot.programDimensions.flatMap((dimension) => dimension.criteria)
        .map((criterion) => [criterion.criterionId, criterion] as const),
    );
    const criterionEvaluations: MainTestCriterionEvaluation[] = [...new Set(criterionIds)]
      .filter((criterionId) => snapshotCriteria.has(criterionId))
      .map((criterionId) => {
        const criterion = snapshotCriteria.get(criterionId)!;
        return {
          criterionId,
          criterionName: criterion.criterion.name,
          score,
          weight: criterion.criteriaWeight,
          status: "ASSESSED",
          feedback,
          evidence,
        };
      });

    return {
      sessionQuestionId: sessionQuestion.id,
      candidateAnswerId: answer.id,
      questionType: QuestionType.QCM,
      score,
      feedback,
      evidence,
      criterionEvaluations,
      strengths: score === 100 ? [feedback] : [],
      improvements: score < 100 ? [feedback] : [],
      evaluationStatus: MainTestEvaluationStatus.COMPLETED,
    };
  }
}

export const qcmEvaluationService = new QcmEvaluationService();