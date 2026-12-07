"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MainTestMediaQuestionConfig1795910400000 = void 0;
class MainTestMediaQuestionConfig1795910400000 {
    constructor() {
        this.name = "MainTestMediaQuestionConfig1795910400000";
    }
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "question" ADD COLUMN IF NOT EXISTS "recordingMode" character varying`);
        await queryRunner.query(`ALTER TABLE "question" ADD COLUMN IF NOT EXISTS "minDurationSeconds" integer`);
        await queryRunner.query(`ALTER TABLE "question" ADD COLUMN IF NOT EXISTS "maxDurationSeconds" integer`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "question" DROP COLUMN IF EXISTS "maxDurationSeconds"`);
        await queryRunner.query(`ALTER TABLE "question" DROP COLUMN IF EXISTS "minDurationSeconds"`);
        await queryRunner.query(`ALTER TABLE "question" DROP COLUMN IF EXISTS "recordingMode"`);
    }
}
exports.MainTestMediaQuestionConfig1795910400000 = MainTestMediaQuestionConfig1795910400000;
