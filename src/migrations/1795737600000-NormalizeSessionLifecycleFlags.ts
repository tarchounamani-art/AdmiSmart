import { MigrationInterface, QueryRunner } from "typeorm";

export class NormalizeSessionLifecycleFlags1795737600000 implements MigrationInterface {
  name = "NormalizeSessionLifecycleFlags1795737600000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE "session"
      SET "completed" = false
      WHERE "status" IN ('ABANDONED', 'EXPIRED')
        AND "completed" = true
    `);

    await queryRunner.query(`
      UPDATE "session"
      SET "completed" = true
      WHERE "status" = 'COMPLETED'
        AND "completed" = false
    `);
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    // Lifecycle status remains authoritative; no safe inverse for flag values.
  }
}
