import { MigrationInterface, QueryRunner } from "typeorm";

export class MainConfigRecordingSettings1796170000000 implements MigrationInterface {
  name = "MainConfigRecordingSettings1796170000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "config_main" ADD COLUMN IF NOT EXISTS "mediaType" character varying NOT NULL DEFAULT 'VIDEO'`);
    await queryRunner.query(`ALTER TABLE "config_main" ADD COLUMN IF NOT EXISTS "minDurationSeconds" integer NOT NULL DEFAULT 10`);
    await queryRunner.query(`ALTER TABLE "config_main" ADD COLUMN IF NOT EXISTS "maxDurationSeconds" integer NOT NULL DEFAULT 120`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "config_main" DROP COLUMN IF EXISTS "maxDurationSeconds"`);
    await queryRunner.query(`ALTER TABLE "config_main" DROP COLUMN IF EXISTS "minDurationSeconds"`);
    await queryRunner.query(`ALTER TABLE "config_main" DROP COLUMN IF EXISTS "mediaType"`);
  }
}