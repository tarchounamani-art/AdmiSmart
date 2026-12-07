import { EntityManager } from "typeorm";
import { Question } from "../entity/Question";
import { QuestionOption } from "../entity/QuestionOption";
import { SessionQuestion } from "../entity/SessionQuestion";
import { Program } from "../entity/Program";
import { Language } from "../enums/Language";
import { QuestionType } from "../enums/QuestionType";
import { TestCategory } from "../enums/TestCategory";
import { GeneratedQuestion } from "./MainQuestionGenerationService";

const AI_QUESTION_TYPES = [QuestionType.QCM, QuestionType.QROC, QuestionType.WRITING, QuestionType.MEDIA] as const;
type AiQuestionType = (typeof AI_QUESTION_TYPES)[number];

export class AiQuestionValidationError extends Error {
    constructor(public readonly issues: string[]) {
        super(`Invalid AI-generated questions: ${issues.join("; ")}`);
        this.name = "AiQuestionValidationError";
    }
}

export type PersistAiQuestionsInput = {
    questions: GeneratedQuestion[];
    language: Language;
    program?: Program | null;
};

const normalise = (value: unknown): string => (typeof value === "string" ? value.trim() : "");
const sameText = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase();
const unique = (values: string[]): string[] => values.filter((v, i) => values.findIndex((o) => sameText(o, v)) === i);

const QROC_LABELS: Record<string, { expected: string; accepted: string }> = {
    FR: { expected: "Réponse attendue", accepted: "Réponses acceptées" },
    EN: { expected: "Expected answer", accepted: "Accepted answers" },
    AR: { expected: "الإجابة المتوقعة", accepted: "الإجابات المقبولة" },
};

/**
 * QROC: the AI returns the main answer (correctAnswer) and the accepted variants (options).
 * They are stored as evaluation guidance in Question.expectation (no QuestionOption rows for QROC).
 */
export function buildQrocExpectation(language: Language, correctAnswer: string, accepted: string[]): string {
    const labels = QROC_LABELS[language] ?? QROC_LABELS.EN;
    const answers = unique([correctAnswer, ...accepted].filter(Boolean));
    const main = answers[0];
    const others = answers.slice(1);
    return others.length > 0
        ? `${labels.expected}: ${main}. ${labels.accepted}: ${answers.join("; ")}.`
        : `${labels.expected}: ${main}.`;
}

export class AiQuestionPersistenceService {
    /**
     * Checks the AI response before anything is written. Throws AiQuestionValidationError listing every problem.
     * When expectedCounts is given, the number of questions per type must match it exactly.
     */
    validate(questions: GeneratedQuestion[], expectedCounts?: Record<string, number>): void {
        const issues: string[] = [];

        if (!Array.isArray(questions) || questions.length === 0) {
            throw new AiQuestionValidationError(["the AI service returned no questions"]);
        }

        questions.forEach((q, index) => {
            const label = `question #${index + 1}`;
            const type = q?.type as AiQuestionType;

            if (!AI_QUESTION_TYPES.includes(type)) {
                issues.push(`${label}: unsupported type '${q?.type}'`);
                return;
            }
            if (!normalise(q.question)) {
                issues.push(`${label}: question text is empty`);
            }

            const options = (q.options ?? []).map(normalise).filter(Boolean);

            if (type === QuestionType.QCM) {
                if (options.length < 2) {
                    issues.push(`${label}: QCM needs at least 2 options`);
                }
                const correct = normalise(q.correctAnswer);
                if (!correct || options.filter((o) => sameText(o, correct)).length !== 1) {
                    issues.push(`${label}: QCM correctAnswer must match exactly one option`);
                }
            }

            if (type === QuestionType.QROC && !normalise(q.correctAnswer) && options.length === 0) {
                issues.push(`${label}: QROC has no expected answer`);
            }

            if (type === QuestionType.WRITING) {
                if (!normalise(q.expectation)) {
                    issues.push(`${label}: WRITING expectation is missing`);
                }
                const { minLength, maxLength } = q;
                if (minLength != null && (!Number.isInteger(minLength) || minLength <= 0)) {
                    issues.push(`${label}: minLength must be a positive integer`);
                }
                if (maxLength != null && (!Number.isInteger(maxLength) || maxLength <= 0)) {
                    issues.push(`${label}: maxLength must be a positive integer`);
                }
                if (minLength != null && maxLength != null && minLength > maxLength) {
                    issues.push(`${label}: minLength is greater than maxLength`);
                }
            }

            if (type === QuestionType.MEDIA) {
                if (!normalise(q.expectation)) {
                    issues.push(`${label}: MEDIA expectation is missing`);
                }
                if (q.recordingMode !== "AUDIO" && q.recordingMode !== "VIDEO") {
                    issues.push(`${label}: MEDIA recordingMode must be AUDIO or VIDEO`);
                }
                if (!Number.isInteger(q.minDurationSeconds) || (q.minDurationSeconds ?? 0) <= 0) {
                    issues.push(`${label}: MEDIA minDurationSeconds must be a positive integer`);
                }
                if (!Number.isInteger(q.maxDurationSeconds) || (q.maxDurationSeconds ?? 0) <= 0) {
                    issues.push(`${label}: MEDIA maxDurationSeconds must be a positive integer`);
                }
                if (
                    q.minDurationSeconds != null
                    && q.maxDurationSeconds != null
                    && (q.minDurationSeconds > q.maxDurationSeconds || q.maxDurationSeconds > 3600)
                ) {
                    issues.push(`${label}: MEDIA duration range must be ordered and no longer than one hour`);
                }
            }
        });

        if (expectedCounts) {
            for (const [type, expected] of Object.entries(expectedCounts)) {
                const got = questions.filter((q) => q?.type === type).length;
                if (got !== Number(expected ?? 0)) {
                    issues.push(`expected ${expected} ${type} question(s) but received ${got}`);
                }
            }
        }

        if (issues.length > 0) {
            throw new AiQuestionValidationError(issues);
        }
    }

    /**
     * Saves every question and, for QCM, its QuestionOption rows (isCorrect marks the right choice).
     * Runs in manager.transaction: inside an outer transaction TypeORM uses a SAVEPOINT, so a failure
     * rolls back the whole batch and the error is rethrown to the caller.
     */
    async saveGeneratedQuestions(manager: EntityManager, input: PersistAiQuestionsInput): Promise<Question[]> {
        this.validate(input.questions);

        return manager.transaction(async (tx) => {
            const questionRepo = tx.getRepository(Question);
            const optionRepo = tx.getRepository(QuestionOption);
            const saved: Question[] = [];

            for (const generated of input.questions) {
                const type = generated.type as AiQuestionType;
                const options = (generated.options ?? []).map(normalise).filter(Boolean);
                const correctAnswer = normalise(generated.correctAnswer);

                let expectation: string | null = null;
                if (type === QuestionType.WRITING) {
                    expectation = normalise(generated.expectation) || null;
                } else if (type === QuestionType.QROC) {
                    expectation = buildQrocExpectation(input.language, correctAnswer || options[0], options);
                } else if (type === QuestionType.MEDIA) {
                    expectation = normalise(generated.expectation) || null;
                }

                const question = await questionRepo.save(
                    questionRepo.create({
                        text: normalise(generated.question),
                        language: input.language,
                        languageLevel: null,
                        questionType: type,
                        questionCategory: TestCategory.MAIN_TEST,
                        program: input.program ?? undefined,
                        isAiGenerated: true,
                        expectation,
                        minLength: type === QuestionType.WRITING ? generated.minLength ?? null : null,
                        maxLength: type === QuestionType.WRITING ? generated.maxLength ?? null : null,
                        recordingMode: type === QuestionType.MEDIA ? generated.recordingMode ?? null : null,
                        minDurationSeconds: type === QuestionType.MEDIA ? generated.minDurationSeconds ?? null : null,
                        maxDurationSeconds: type === QuestionType.MEDIA ? generated.maxDurationSeconds ?? null : null,
                    })
                );

                // QCM only: one QuestionOption row per choice, linked to its question.
                question.options = [];
                if (type === QuestionType.QCM) {
                    question.options = await optionRepo.save(
                        options.map((text) =>
                            optionRepo.create({
                                text,
                                isCorrect: sameText(text, correctAnswer),
                                question: { id: question.id } as Question,
                            })
                        )
                    );
                }

                saved.push(question);
            }

            return saved;
        });
    }

    /** Links saved questions to a session (SessionQuestion rows), in the generated order. */
    async attachToSession(manager: EntityManager, sessionId: number, questions: Question[]): Promise<SessionQuestion[]> {
        const repo = manager.getRepository(SessionQuestion);
        return repo.save(
            questions.map((question, index) =>
                repo.create({ sessionId, question: { id: question.id } as Question, order: index + 1 })
            )
        );
    }
}

export const aiQuestionPersistenceService = new AiQuestionPersistenceService();
