import { Language } from "../enums/Language";

export type MainQuestionGenerationPayload = {
    language: Language;
    educationalLevel?: string | null;
    interest?: string | null;
    duration?: number | null;
    questionsPerType?: Record<string, number>;
    program: {
        id?: number | null;
        name?: string | null;
        description?: string | null;
        dimensions?: Array<{
            id?: number | null;
            name?: string | null;
            weight?: number | null;
            description?: string | null;
            criteria?: Array<{
                id?: number | null;
                name?: string | null;
                weight?: number | null;
                order?: number | null;
            }>;
        }>;
    };
};

export type GeneratedQuestion = {
    type: "QCM" | "QROC" | "WRITING";
    dimension?: string | null;
    criterion?: string | null;
    question: string;
    options?: string[];
    correctAnswer?: string | null;
    explanation?: string | null;
};

export class MainQuestionGenerationService {
    private readonly apiUrl = process.env.PYTHON_AI_SERVICE_URL || "http://localhost:8001/generate-questions";

    async generateMainTestQuestions(payload: MainQuestionGenerationPayload): Promise<GeneratedQuestion[]> {
        const response = await fetch(this.apiUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`AI generation failed: ${errorText || "unknown error"}`);
        }

        const data = await response.json();

        if (!data || !Array.isArray(data.questions)) {
            throw new Error("AI service returned an invalid question payload");
        }

        return data.questions as GeneratedQuestion[];
    }
}

export const mainQuestionGenerationService = new MainQuestionGenerationService();
