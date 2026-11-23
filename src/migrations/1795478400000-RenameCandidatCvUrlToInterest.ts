import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * candidat.cvUrl -> candidat.interest (text, nullable).
 * RENAME keeps any existing value (synchronize would have dropped cvUrl and created an empty interest column).
 * Idempotent: does nothing if the column was already renamed.
 */
export class RenameCandidatCvUrlToInterest1795478400000 implements MigrationInterface {
    name = "RenameCandidatCvUrlToInterest1795478400000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        const hasCvUrl = await queryRunner.hasColumn("candidat", "cvUrl");
        const hasInterest = await queryRunner.hasColumn("candidat", "interest");

        if (hasCvUrl && !hasInterest) {
            await queryRunner.query(`ALTER TABLE "candidat" RENAME COLUMN "cvUrl" TO "interest"`);
        } else if (!hasInterest) {
            await queryRunner.query(`ALTER TABLE "candidat" ADD COLUMN "interest" text`);
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        const hasCvUrl = await queryRunner.hasColumn("candidat", "cvUrl");
        const hasInterest = await queryRunner.hasColumn("candidat", "interest");

        if (hasInterest && !hasCvUrl) {
            await queryRunner.query(`ALTER TABLE "candidat" RENAME COLUMN "interest" TO "cvUrl"`);
        }
    }
}
