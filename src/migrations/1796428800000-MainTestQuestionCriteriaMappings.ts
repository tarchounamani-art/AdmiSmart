import { MigrationInterface, QueryRunner } from "typeorm";

export class MainTestQuestionCriteriaMappings1796428800000 implements MigrationInterface {
  name = "MainTestQuestionCriteriaMappings1796428800000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`UPDATE "session"
      SET "mainTestEvaluation" = jsonb_set(
        "mainTestEvaluation",
        '{questionCriteriaMappings}',
        '[]'::jsonb,
        true
      )
      WHERE "testCategory" = 'MAIN_TEST'
        AND "mainTestEvaluation" IS NOT NULL
        AND NOT ("mainTestEvaluation" ? 'questionCriteriaMappings')`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`UPDATE "session"
      SET "mainTestEvaluation" = "mainTestEvaluation" - 'questionCriteriaMappings'
      WHERE "testCategory" = 'MAIN_TEST'
        AND "mainTestEvaluation" -> 'questionCriteriaMappings' = '[]'::jsonb`);
  }
}