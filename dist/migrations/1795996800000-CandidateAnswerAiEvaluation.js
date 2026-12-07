"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CandidateAnswerAiEvaluation1795996800000 = void 0;
class CandidateAnswerAiEvaluation1795996800000 {
    constructor() {
        this.name = "CandidateAnswerAiEvaluation1795996800000";
    }
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "candidate_answer" ADD COLUMN IF NOT EXISTS "aiEvaluation" jsonb`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "candidate_answer" DROP COLUMN IF EXISTS "aiEvaluation"`);
    }
}
exports.CandidateAnswerAiEvaluation1795996800000 = CandidateAnswerAiEvaluation1795996800000;
