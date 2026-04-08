
import { TestLanguageConfig } from "../../entity/TestLanguageConfig";
import { Level } from "../../enums/Level";

type EvaluationInput = {
  sessionQuestion: any; // you can replace "any" with your SessionQuestion type
  selectedOptionIds: number[];
};

const DEFAULT_LEVEL_WEIGHTS: Record<string, number> = {
  [Level.A1]: 1,
  [Level.A2]: 2,
  [Level.B1]: 3,
  [Level.B2]: 4,
  [Level.C1]: 5,
  [Level.C2]: 6,
};

const DEFAULT_LEVEL_THRESHOLDS: Record<string, number> = {
  [Level.A1]: 20,
  [Level.A2]: 35,
  [Level.B1]: 50,
  [Level.B2]: 65,
  [Level.C1]: 80,
  [Level.C2]: 95,
};

export class EvaluationService {


evaluate(
  answers: EvaluationInput[],
  config: TestLanguageConfig
)

 {

    const weights = config.levelWeights ?? DEFAULT_LEVEL_WEIGHTS;
    const thresholds = config.levelPercentageThresholds ?? DEFAULT_LEVEL_THRESHOLDS;

    // Correctly defining a type, not a value
interface Option {
  id: number;
  text: string;
  isCorrect: boolean;
}

    const levelScores: Record<string, { earned: number; max: number }> = {};
    let totalScore = 0;
    let maxScore = 0;

    for (const answer of answers) {

      const question = answer.sessionQuestion.question;
      const level: Level = question.languageLevel;
      const weight = weights[level] ?? 1;

      if (!levelScores[level]) {
        levelScores[level] = { earned: 0, max: 0 };
      }

      levelScores[level].max += weight;
      maxScore += weight;

    const allOptions: Option[] = question.options ?? [];
    const correctOptions = allOptions.filter((o: Option) => o.isCorrect);
    const wrongOptions = allOptions.filter((o: Option) => !o.isCorrect);  

      const totalCorrect = correctOptions.length;
      const totalWrong = wrongOptions.length;

      const selectedIds = answer.selectedOptionIds ?? [];

      const correctSelected = correctOptions.filter(o =>
        selectedIds.includes(o.id)
      ).length;

      const wrongSelected = wrongOptions.filter(o =>
        selectedIds.includes(o.id)
      ).length;

      const correctRatio = correctSelected / totalCorrect;
      const wrongPenalty = totalWrong > 0 ? wrongSelected / totalWrong : 0;

      const normalizedScore = Math.max(0, correctRatio - wrongPenalty);

      const finalEarned = normalizedScore * weight;

      levelScores[level].earned += finalEarned;
      totalScore += finalEarned;
    }

    // ✅ Global percentage (still useful for analytics)
    const globalPercentage = maxScore > 0
      ? (totalScore / maxScore) * 100
      : 0;

    // ✅ Percentage per level
    const levelPercentages: Record<string, number> = {};

    for (const level in levelScores) {
      const { earned, max } = levelScores[level];

      levelPercentages[level] = max > 0
        ? Math.round((earned / max) * 100 * 100) / 100
        : 0;
    }

    // ✅ 🔥 NEW LOGIC: Progressive CEFR validation (per-level)
    const orderedLevels: Level[] = [
      Level.A1, Level.A2, Level.B1,
      Level.B2, Level.C1, Level.C2,
    ];

    let finalLevel: Level | null = null;

    for (const lvl of orderedLevels) {

      const levelPercentage = levelPercentages[lvl] ?? 0;
      const threshold = thresholds[lvl];

      if (levelPercentage >= threshold) {
        finalLevel = lvl;
      } else {
        break; // 🚨 stop at first failed level
      }
    }

    return {
      totalScore:       Math.round(totalScore * 100) / 100,
      maxScore:         Math.round(maxScore * 100) / 100,
      globalPercentage: Math.round(globalPercentage * 100) / 100,
      levelScores,
      levelPercentages,
      finalLevel
    };
  }
}