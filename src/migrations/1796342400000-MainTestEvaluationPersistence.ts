import { MigrationInterface, QueryRunner } from "typeorm";

export class MainTestEvaluationPersistence1796342400000 implements MigrationInterface {
  name = "MainTestEvaluationPersistence1796342400000";

  public async up(queryRunner: QueryRunner): Promise<void> {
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

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "session" DROP COLUMN IF EXISTS "mainTestEvaluation"`);
  }
}