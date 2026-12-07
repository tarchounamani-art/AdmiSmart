import { MigrationInterface, QueryRunner } from "typeorm";

export class ConfigMainLanguageProgram1796203200000 implements MigrationInterface {
  name = "ConfigMainLanguageProgram1796203200000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "config_main" ADD COLUMN IF NOT EXISTS "language" "language_enum"`);
    await queryRunner.query(`ALTER TABLE "config_main" ADD COLUMN IF NOT EXISTS "programId" integer`);
    await queryRunner.query(`DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'FK_config_main_program'
        ) THEN
          ALTER TABLE "config_main"
            ADD CONSTRAINT "FK_config_main_program"
            FOREIGN KEY ("programId") REFERENCES "program"("id")
            ON DELETE SET NULL ON UPDATE NO ACTION;
        END IF;
      END $$`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "config_main" DROP CONSTRAINT IF EXISTS "FK_config_main_program"`);
    await queryRunner.query(`ALTER TABLE "config_main" DROP COLUMN IF EXISTS "programId"`);
    await queryRunner.query(`ALTER TABLE "config_main" DROP COLUMN IF EXISTS "language"`);
  }
}
