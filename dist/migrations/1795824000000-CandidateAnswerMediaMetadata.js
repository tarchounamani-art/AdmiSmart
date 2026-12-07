"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CandidateAnswerMediaMetadata1795824000000 = void 0;
class CandidateAnswerMediaMetadata1795824000000 {
    constructor() {
        this.name = "CandidateAnswerMediaMetadata1795824000000";
    }
    async up(queryRunner) {
        await queryRunner.query(`DO $$ BEGIN
      CREATE TYPE "candidate_answer_media_type_enum" AS ENUM ('AUDIO', 'VIDEO');
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$`);
        await queryRunner.query(`DO $$ BEGIN
      CREATE TYPE "candidate_answer_transcription_status_enum" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$`);
        await queryRunner.query(`ALTER TABLE "candidate_answer" ADD COLUMN IF NOT EXISTS "mediaUrl" text`);
        await queryRunner.query(`ALTER TABLE "candidate_answer" ADD COLUMN IF NOT EXISTS "mediaType" "candidate_answer_media_type_enum"`);
        await queryRunner.query(`ALTER TABLE "candidate_answer" ADD COLUMN IF NOT EXISTS "mimeType" text`);
        await queryRunner.query(`ALTER TABLE "candidate_answer" ADD COLUMN IF NOT EXISTS "mediaDuration" double precision`);
        await queryRunner.query(`ALTER TABLE "candidate_answer" ADD COLUMN IF NOT EXISTS "transcription" text`);
        await queryRunner.query(`ALTER TABLE "candidate_answer" ADD COLUMN IF NOT EXISTS "transcriptionStatus" "candidate_answer_transcription_status_enum"`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "candidate_answer"
      DROP COLUMN IF EXISTS "transcriptionStatus",
      DROP COLUMN IF EXISTS "transcription",
      DROP COLUMN IF EXISTS "mediaDuration",
      DROP COLUMN IF EXISTS "mimeType",
      DROP COLUMN IF EXISTS "mediaType",
      DROP COLUMN IF EXISTS "mediaUrl"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "candidate_answer_transcription_status_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "candidate_answer_media_type_enum"`);
    }
}
exports.CandidateAnswerMediaMetadata1795824000000 = CandidateAnswerMediaMetadata1795824000000;
