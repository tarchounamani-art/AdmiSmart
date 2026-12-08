"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MainTestEvaluationPersistence1796342400000 = void 0;
class MainTestEvaluationPersistence1796342400000 {
    constructor() {
        this.name = "MainTestEvaluationPersistence1796342400000";
    }
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "session" ADD COLUMN IF NOT EXISTS "mainTestEvaluation" jsonb`);
        await queryRunner.query(`UPDATE "session"
      SET "mainTestEvaluation" = '{
        "evaluationStatus": "PENDING",
        "evaluatedAt": null,
        "globalScore": null,
        "questionResults": [],
        "criterionScores": [],
        "dimensionScores": [],
        "strengths": [],
        "improvements": [],
        "juryStatus": "PENDING",
        "juryComment": null,
        "juryScore": null
      }'::jsonb
      WHERE "testCategory" = 'MAIN_TEST' AND "mainTestEvaluation" IS NULL`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "session" DROP COLUMN IF EXISTS "mainTestEvaluation"`);
    }
}
exports.MainTestEvaluationPersistence1796342400000 = MainTestEvaluationPersistence1796342400000;
