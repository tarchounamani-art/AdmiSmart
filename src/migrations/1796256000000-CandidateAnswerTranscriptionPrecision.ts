import { MigrationInterface, QueryRunner } from "typeorm";

export class CandidateAnswerTranscriptionPrecision1796256000000 implements MigrationInterface {
  name = "CandidateAnswerTranscriptionPrecision1796256000000";

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "candidate_answer" ADD COLUMN IF NOT EXISTS "transcriptionPrecision" double precision`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "candidate_answer" DROP COLUMN IF EXISTS "transcriptionPrecision"`);
  }
}
