import { MigrationInterface, QueryRunner } from "typeorm";

export class MainConfigMediaQuestionPrompt1796083200000 implements MigrationInterface {
  name = "MainConfigMediaQuestionPrompt1796083200000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "config_main" ADD COLUMN IF NOT EXISTS "mediaQuestionPrompt" text`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "config_main" DROP COLUMN IF EXISTS "mediaQuestionPrompt"`);
  }
}