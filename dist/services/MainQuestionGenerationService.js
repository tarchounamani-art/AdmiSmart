"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mainQuestionGenerationService = exports.MainQuestionGenerationService = void 0;
class MainQuestionGenerationService {
    constructor() {
        this.apiUrl = process.env.PYTHON_AI_SERVICE_URL || "http://localhost:8001/generate-questions";
    }
    async generateMainTestQuestions(payload) {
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
            return data.questions;
        }
        catch (error) {
            if (error?.name === "AbortError") {
                throw new Error("AI service request timed out after 300 seconds");
            }
            throw new Error(error?.message || "AI generation request failed");
        }
        finally {
            clearTimeout(timeoutId);
        }
    }
    async mapQuestionCriteria(questions, criteria) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 300000);
        const baseUrl = this.apiUrl.replace(/\/generate-questions\/?$/, "");
        try {
            const response = await fetch(`${baseUrl}/map-question-criteria`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ questions, criteria }),
                signal: controller.signal,
            });
            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`AI criterion mapping failed: ${errorText || "unknown error"}`);
            }
            const data = await response.json();
            if (!data || !Array.isArray(data.mappings)) {
                throw new Error("AI service returned an invalid criterion mapping payload");
            }
            return data.mappings;
        }
        catch (error) {
            if (error?.name === "AbortError") {
                throw new Error("AI criterion mapping request timed out after 300 seconds");
            }
            throw new Error(error?.message || "AI criterion mapping request failed");
        }
        finally {
            clearTimeout(timeoutId);
        }
    }
}
exports.MainQuestionGenerationService = MainQuestionGenerationService;
exports.mainQuestionGenerationService = new MainQuestionGenerationService();
