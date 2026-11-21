import { Language } from "../enums/Language";

export type MainQuestionGenerationPayload = {
    language: Language;
    educationalLevel?: string | null;
    interest?: string | null;
    duration?: number | null;
    questionsPerType?: Record<string, number>;
    /** Program snapshot: dimensions and criteria are identified by their name. */
    programSnapshot: {
        name?: string | null;
        description?: string | null;
        dimensions?: Array<{
            name?: string | null;
            description?: string | null;
            weight?: number | null;
            criteria?: Array<{
                name?: string | null;
                description?: string | null;
                weight?: number | null;
                order?: number | null;
            }>;
        }>;
    };
};

export type GeneratedQuestion = {
    type: "QCM" | "QROC" | "WRITING";
    question: string;
    /** QCM: the 4 choices shown to the candidate. QROC: accepted short answers (for grading, not shown). WRITING: [] */
    options: string[];
    /** QCM: text of the correct option. QROC: main accepted answer. WRITING: absent */
    correctAnswer?: string;
    /** WRITING only (always present): what is expected from the candidate, used by the evaluation step */
    expectation?: string;
    /** WRITING only (always present): expected answer length in words */
    minLength?: number;
    maxLength?: number;
};

export class MainQuestionGenerationService {
    private readonly apiUrl = process.env.PYTHON_AI_SERVICE_URL || "http://localhost:8001/generate-questions";

    async generateMainTestQuestions(payload: MainQuestionGenerationPayload): Promise<GeneratedQuestion[]> {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 300000);

        try {
            const response = await fetch(this.apiUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(payload),
                signal: controller.signal,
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
        } catch (error: any) {
            if (error?.name === "AbortError") {
                throw new Error("AI service request timed out after 300 seconds");
            }

            throw new Error(error?.message || "AI generation request failed");
        } finally {
            clearTimeout(timeoutId);
        }
    }
}

export const mainQuestionGenerationService = new MainQuestionGenerationService();
