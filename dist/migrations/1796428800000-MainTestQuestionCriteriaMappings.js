"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MainTestQuestionCriteriaMappings1796428800000 = void 0;
class MainTestQuestionCriteriaMappings1796428800000 {
    constructor() {
        this.name = "MainTestQuestionCriteriaMappings1796428800000";
    }
    async up(queryRunner) {
        await queryRunner.query(`UPDATE "session"
      SET "mainTestEvaluation" = jsonb_set(
        "mainTestEvaluation",
        '{questionCriteriaMappings}',
        '[]'::jsonb,
        true
      )
      WHERE "testCategory" = 'MAIN_TEST'
        AND "mainTestEvaluation" IS NOT NULL
        AND NOT ("mainTestEvaluation" ? 'questionCriteriaMappings')`);
    }
    async down(queryRunner) {
        await queryRunner.query(`UPDATE "session"
      SET "mainTestEvaluation" = "mainTestEvaluation" - 'questionCriteriaMappings'
      WHERE "testCategory" = 'MAIN_TEST'
        AND "mainTestEvaluation" -> 'questionCriteriaMappings' = '[]'::jsonb`);
    }
}
exports.MainTestQuestionCriteriaMappings1796428800000 = MainTestQuestionCriteriaMappings1796428800000;
