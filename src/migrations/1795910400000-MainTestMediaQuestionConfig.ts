import { MigrationInterface, QueryRunner } from "typeorm";

export class MainTestMediaQuestionConfig1795910400000 implements MigrationInterface {
  name = "MainTestMediaQuestionConfig1795910400000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "question" ADD COLUMN IF NOT EXISTS "recordingMode" character varying`);
    await queryRunner.query(`ALTER TABLE "question" ADD COLUMN IF NOT EXISTS "minDurationSeconds" integer`);
    await queryRunner.query(`ALTER TABLE "question" ADD COLUMN IF NOT EXISTS "maxDurationSeconds" integer`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "question" DROP COLUMN IF EXISTS "maxDurationSeconds"`);
    await queryRunner.query(`ALTER TABLE "question" DROP COLUMN IF EXISTS "minDurationSeconds"`);
    await queryRunner.query(`ALTER TABLE "question" DROP COLUMN IF EXISTS "recordingMode"`);
  }
}