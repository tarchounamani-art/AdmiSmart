"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RenameCandidatCvUrlToInterest1795478400000 = void 0;
/**
 * candidat.cvUrl -> candidat.interest (text, nullable).
 * RENAME keeps any existing value (synchronize would have dropped cvUrl and created an empty interest column).
 * Idempotent: does nothing if the column was already renamed.
 */
class RenameCandidatCvUrlToInterest1795478400000 {
    constructor() {
        this.name = "RenameCandidatCvUrlToInterest1795478400000";
    }
    async up(queryRunner) {
        const hasCvUrl = await queryRunner.hasColumn("candidat", "cvUrl");
        const hasInterest = await queryRunner.hasColumn("candidat", "interest");
        if (hasCvUrl && !hasInterest) {
            await queryRunner.query(`ALTER TABLE "candidat" RENAME COLUMN "cvUrl" TO "interest"`);
        }
        else if (!hasInterest) {
            await queryRunner.query(`ALTER TABLE "candidat" ADD COLUMN "interest" text`);
        }
    }
    async down(queryRunner) {
        const hasCvUrl = await queryRunner.hasColumn("candidat", "cvUrl");
        const hasInterest = await queryRunner.hasColumn("candidat", "interest");
        if (hasInterest && !hasCvUrl) {
            await queryRunner.query(`ALTER TABLE "candidat" RENAME COLUMN "interest" TO "cvUrl"`);
        }
    }
}
exports.RenameCandidatCvUrlToInterest1795478400000 = RenameCandidatCvUrlToInterest1795478400000;
