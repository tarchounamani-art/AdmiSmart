"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mainQuestionGenerationService = exports.MainQuestionGenerationService = void 0;
class MainQuestionGenerationService {
    constructor() {
        this.apiUrl = process.env.PYTHON_AI_SERVICE_URL || "http://localhost:8001/generate-questions";
    }
    async generateMainTestQuestions(payload) {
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
        return data.questions;
    }
}
exports.MainQuestionGenerationService = MainQuestionGenerationService;
exports.mainQuestionGenerationService = new MainQuestionGenerationService();
