"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiGeneratedQuestionColumns1795305600000 = void 0;
/**
 * AI-generated MAIN_TEST questions.
 *
 * up:
 *  - question.isAiGenerated (default false -> every existing/manual question stays false)
 *  - question.expectation, question.minLength, question.maxLength (nullable)
 *  - question.languageLevel becomes nullable (MAIN_TEST questions have no CECRL level)
 *  - removes question.correctAnswer / question.acceptedAnswers (introduced earlier for QROC only):
 *    any QROC value is first copied into question.expectation, so no data is lost.
 *    QCM correctness stays on question_option.isCorrect.
 *
 * Idempotent (IF [NOT] EXISTS): safe on a database already updated by `synchronize` in development.
 */
class AiGeneratedQuestionColumns1795305600000 {
    constructor() {
        this.name = "AiGeneratedQuestionColumns1795305600000";
    }
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "question" ADD COLUMN IF NOT EXISTS "isAiGenerated" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "question" ADD COLUMN IF NOT EXISTS "expectation" text`);
        await queryRunner.query(`ALTER TABLE "question" ADD COLUMN IF NOT EXISTS "minLength" integer`);
        await queryRunner.query(`ALTER TABLE "question" ADD COLUMN IF NOT EXISTS "maxLength" integer`);
        await queryRunner.query(`ALTER TABLE "question" ALTER COLUMN "languageLevel" DROP NOT NULL`);
        const hasCorrectAnswer = await queryRunner.hasColumn("question", "correctAnswer");
        const hasAcceptedAnswers = await queryRunner.hasColumn("question", "acceptedAnswers");
        if (hasCorrectAnswer || hasAcceptedAnswers) {
            const correct = hasCorrectAnswer ? `q."correctAnswer"` : `NULL::text`;
            const accepted = hasAcceptedAnswers ? `q."acceptedAnswers"` : `NULL::jsonb`;
            // Keep the QROC answers: "Expected answer: X. Accepted answers: X; Y."
            await queryRunner.query(`
                UPDATE "question" q
                SET "expectation" =
                    'Expected answer: ' || COALESCE(${correct}, ${accepted} ->> 0) ||
                    COALESCE('. Accepted answers: ' ||
                        (SELECT string_agg(v, '; ') FROM jsonb_array_elements_text(${accepted}) AS v), '') || '.'
                WHERE q."questionType" = 'QROC'
                  AND q."expectation" IS NULL
                  AND (${correct} IS NOT NULL OR ${accepted} IS NOT NULL)
            `);
        }
        await queryRunner.query(`ALTER TABLE "question" DROP COLUMN IF EXISTS "correctAnswer"`);
        await queryRunner.query(`ALTER TABLE "question" DROP COLUMN IF EXISTS "acceptedAnswers"`);
    }
    async down(queryRunner) {
        const [{ count }] = await queryRunner.query(`SELECT count(*)::int AS count FROM "question" WHERE "languageLevel" IS NULL`);
        if (count > 0) {
            throw new Error(`Cannot revert: ${count} question(s) have no languageLevel (AI-generated MAIN_TEST questions). ` +
                `Remove or update them before reverting this migration.`);
        }
        await queryRunner.query(`ALTER TABLE "question" ALTER COLUMN "languageLevel" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "question" DROP COLUMN IF EXISTS "maxLength"`);
        await queryRunner.query(`ALTER TABLE "question" DROP COLUMN IF EXISTS "minLength"`);
        await queryRunner.query(`ALTER TABLE "question" DROP COLUMN IF EXISTS "expectation"`);
        await queryRunner.query(`ALTER TABLE "question" DROP COLUMN IF EXISTS "isAiGenerated"`);
    }
}
exports.AiGeneratedQuestionColumns1795305600000 = AiGeneratedQuestionColumns1795305600000;
