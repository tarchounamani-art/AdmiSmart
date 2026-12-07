import { MigrationInterface, QueryRunner } from "typeorm";

export class CandidateAnswerAiEvaluation1795996800000 implements MigrationInterface {
  name = "CandidateAnswerAiEvaluation1795996800000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "candidate_answer" ADD COLUMN IF NOT EXISTS "aiEvaluation" jsonb`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "candidate_answer" DROP COLUMN IF EXISTS "aiEvaluation"`);
  }
}