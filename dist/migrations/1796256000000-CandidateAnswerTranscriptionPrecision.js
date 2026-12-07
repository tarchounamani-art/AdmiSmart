"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CandidateAnswerTranscriptionPrecision1796256000000 = void 0;
class CandidateAnswerTranscriptionPrecision1796256000000 {
    constructor() {
        this.name = "CandidateAnswerTranscriptionPrecision1796256000000";
    }
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "candidate_answer" ADD COLUMN IF NOT EXISTS "transcriptionPrecision" double precision`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "candidate_answer" DROP COLUMN IF EXISTS "transcriptionPrecision"`);
    }
}
exports.CandidateAnswerTranscriptionPrecision1796256000000 = CandidateAnswerTranscriptionPrecision1796256000000;
