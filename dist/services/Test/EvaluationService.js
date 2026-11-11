"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EvaluationService = void 0;
const Level_1 = require("../../enums/Level");
const DEFAULT_LEVEL_WEIGHTS = {
    [Level_1.Level.A1]: 1,
    [Level_1.Level.A2]: 2,
    [Level_1.Level.B1]: 3,
    [Level_1.Level.B2]: 4,
    [Level_1.Level.C1]: 5,
    [Level_1.Level.C2]: 6,
};
const DEFAULT_LEVEL_THRESHOLDS = {
    [Level_1.Level.A1]: 20,
    [Level_1.Level.A2]: 35,
    [Level_1.Level.B1]: 50,
    [Level_1.Level.B2]: 65,
    [Level_1.Level.C1]: 80,
    [Level_1.Level.C2]: 95,
};
class EvaluationService {
    evaluate(answers, config) {
        const weights = config.levelWeights ?? DEFAULT_LEVEL_WEIGHTS;
        const thresholds = config.levelPercentageThresholds ?? DEFAULT_LEVEL_THRESHOLDS;
        const levelScores = {};
        let totalScore = 0;
        let maxScore = 0;
        for (const answer of answers) {
            const question = answer.sessionQuestion?.question;
            const rawLevel = question?.languageLevel ?? question?.Level;
            if (!rawLevel) {
                continue;
            }
            const level = rawLevel;
            const weight = weights[level] ?? 1;
            if (!levelScores[level]) {
                levelScores[level] = { earned: 0, max: 0 };
            }
            levelScores[level].max += weight;
            maxScore += weight;
            const allOptions = Array.isArray(question.options) ? question.options : [];
            const correctOptions = allOptions.filter((o) => o.isCorrect === true);
            const wrongOptions = allOptions.filter((o) => o.isCorrect !== true);
            const totalCorrect = correctOptions.length;
            const totalWrong = wrongOptions.length;
            const selectedIds = answer.selectedOptionIds ?? [];
            const correctSelected = correctOptions.filter(o => selectedIds.includes(o.id)).length;
            const wrongSelected = wrongOptions.filter(o => selectedIds.includes(o.id)).length;
            const correctRatio = totalCorrect > 0 ? correctSelected / totalCorrect : 0;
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
        const levelPercentages = {};
        for (const level in levelScores) {
            const { earned, max } = levelScores[level];
            levelPercentages[level] = max > 0
                ? Math.round((earned / max) * 100 * 100) / 100
                : 0;
        }
        // ✅ 🔥 NEW LOGIC: Progressive CEFR validation (per-level)
        const orderedLevels = [
            Level_1.Level.A1, Level_1.Level.A2, Level_1.Level.B1,
            Level_1.Level.B2, Level_1.Level.C1, Level_1.Level.C2,
        ];
        let finalLevel = null;
        for (const lvl of orderedLevels) {
            const levelPercentage = levelPercentages[lvl] ?? 0;
            const threshold = thresholds[lvl];
            if (levelPercentage >= threshold) {
                finalLevel = lvl;
            }
            else {
                break; // 🚨 stop at first failed level
            }
        }
        // Note: finalLevel remains the last level that met its threshold.
        return {
            totalScore: Math.round(totalScore * 100) / 100,
            maxScore: Math.round(maxScore * 100) / 100,
            globalPercentage: Math.round(globalPercentage * 100) / 100,
            levelScores,
            levelPercentages,
            finalLevel
        };
    }
}
exports.EvaluationService = EvaluationService;
