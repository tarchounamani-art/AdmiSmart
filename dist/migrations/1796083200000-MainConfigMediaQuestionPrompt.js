"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MainConfigMediaQuestionPrompt1796083200000 = void 0;
class MainConfigMediaQuestionPrompt1796083200000 {
    constructor() {
        this.name = "MainConfigMediaQuestionPrompt1796083200000";
    }
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "config_main" ADD COLUMN IF NOT EXISTS "mediaQuestionPrompt" text`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "config_main" DROP COLUMN IF EXISTS "mediaQuestionPrompt"`);
    }
}
exports.MainConfigMediaQuestionPrompt1796083200000 = MainConfigMediaQuestionPrompt1796083200000;
