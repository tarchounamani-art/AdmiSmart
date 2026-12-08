import { QuestionType } from "../enums/QuestionType";
import { SessionProgramSnapshot } from "../entity/Session";
import {
    mainQuestionGenerationService,
    QuestionCriteriaMappingInput,
    QuestionCriteriaMappingResponse,
    SnapshotCriterionForMapping,
} from "./MainQuestionGenerationService";

export type QuestionCriteriaMappingQuestion = {
    statement: string;
    questionType: QuestionType;
    instructions?: string | null;
    expectedAnswer?: string | null;
};

export type QuestionCriteriaAiMapper = (
    questions: QuestionCriteriaMappingInput[],
    criteria: SnapshotCriterionForMapping[],
) => Promise<QuestionCriteriaMappingResponse[]>;

export class InvalidQuestionCriteriaMappingError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "InvalidQuestionCriteriaMappingError";
    }
}

const STOP_WORDS = new Set([
    "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "in", "is", "it", "of", "on", "or", "the", "to", "with",
    "au", "aux", "avec", "dans", "de", "des", "du", "elle", "en", "et", "la", "le", "les", "ou", "par", "pour", "un", "une",
]);

function tokens(value: string): string[] {
    return (value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
        .filter((token) => !STOP_WORDS.has(token));
}

function snapshotCriteria(snapshot: SessionProgramSnapshot): SnapshotCriterionForMapping[] {
    return snapshot.programDimensions.flatMap((dimension) =>
        dimension.criteria.map((criterion) => ({
            dimensionId: dimension.dimensionId,
            dimensionName: dimension.dimensionName,
            criterionId: criterion.criterionId,
            criterionName: criterion.criterion.name,
            criterionDescription: criterion.criterion.description,
        })),
    );
}

function deterministicCriterionIds(
    question: QuestionCriteriaMappingQuestion,
    criteria: SnapshotCriterionForMapping[],
): { criterionIds: number[]; confident: boolean } {
    const questionTokens = new Set(tokens([
        question.statement,
        question.questionType,
        question.instructions ?? "",
        question.expectedAnswer ?? "",
    ].join(" ")));

    const exactMatches = criteria
        .filter((criterion) => {
            const nameTokens = tokens(criterion.criterionName);
            return nameTokens.length > 0 && nameTokens.every((token) => questionTokens.has(token));
        })
        .map((criterion) => criterion.criterionId);
    const matchedIds = new Set(exactMatches);
    const hasPlausibleAlternative = criteria.some((criterion) => {
        if (matchedIds.has(criterion.criterionId)) return false;
        const criterionTokens = tokens(`${criterion.criterionName} ${criterion.criterionDescription ?? ""}`);
        const overlappingTokens = criterionTokens.filter((token) => questionTokens.has(token));
        return overlappingTokens.length > 0 && overlappingTokens.length / criterionTokens.length >= 0.25;
    });

    return {
        criterionIds: [...matchedIds],
        confident: matchedIds.size > 0 && !hasPlausibleAlternative,
    };
}

export class QuestionCriteriaMappingService {
    constructor(
        private readonly aiMapper: QuestionCriteriaAiMapper = (questions, criteria) =>
            mainQuestionGenerationService.mapQuestionCriteria(questions, criteria),
    ) {}

    async mapQuestions(
        questions: QuestionCriteriaMappingQuestion[],
        snapshot: SessionProgramSnapshot,
    ): Promise<number[][]> {
        const criteria = snapshotCriteria(snapshot);
        const validCriterionIds = new Set(criteria.map((criterion) => criterion.criterionId));
        const deterministicMappings = questions.map((question) => deterministicCriterionIds(question, criteria));
        const mappings = deterministicMappings.map((mapping) => mapping.criterionIds);
        const unresolved: QuestionCriteriaMappingInput[] = [];

        mappings.forEach((_criterionIds, questionIndex) => {
            if (!deterministicMappings[questionIndex].confident) {
                const question = questions[questionIndex];
                unresolved.push({
                    questionIndex,
                    statement: question.statement,
                    questionType: question.questionType,
                    instructions: question.instructions ?? null,
                    expectedAnswer: question.expectedAnswer ?? null,
                });
            }
        });

        if (unresolved.length === 0 || criteria.length === 0) return mappings;

        const aiMappings = await this.aiMapper(unresolved, criteria);
        const expectedIndexes = new Set(unresolved.map((question) => question.questionIndex));
        const receivedIndexes = new Set<number>();

        for (const mapping of aiMappings) {
            if (!expectedIndexes.has(mapping.questionIndex) || receivedIndexes.has(mapping.questionIndex)) {
                throw new InvalidQuestionCriteriaMappingError("AI returned a missing, duplicate, or unexpected question index");
            }
            if (!Array.isArray(mapping.criterionIds)) {
                throw new InvalidQuestionCriteriaMappingError(`AI returned invalid criterion IDs for question ${mapping.questionIndex}`);
            }

            for (const criterionId of mapping.criterionIds) {
                if (!Number.isInteger(criterionId) || !validCriterionIds.has(criterionId)) {
                    throw new InvalidQuestionCriteriaMappingError(
                        `AI returned criterion ID ${criterionId} outside the session program snapshot`,
                    );
                }
            }
            if (new Set(mapping.criterionIds).size !== mapping.criterionIds.length) {
                throw new InvalidQuestionCriteriaMappingError(`AI returned duplicate criterion IDs for question ${mapping.questionIndex}`);
            }

            mappings[mapping.questionIndex] = mapping.criterionIds;
            receivedIndexes.add(mapping.questionIndex);
        }

        if (receivedIndexes.size !== expectedIndexes.size) {
            throw new InvalidQuestionCriteriaMappingError("AI did not return a mapping for every unresolved question");
        }

        return mappings;
    }
}

export const questionCriteriaMappingService = new QuestionCriteriaMappingService();