"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.writingEvaluationService = exports.WritingEvaluationService = void 0;
const PythonTextEvaluationClient_1 = require("./PythonTextEvaluationClient");
class WritingEvaluationService {
    evaluate(sessionQuestion, answer, language, programSnapshot, criterionIds) {
        const context = {
            sessionQuestion,
            answer,
            language,
            programSnapshot,
            criterionIds,
        };
        return (0, PythonTextEvaluationClient_1.evaluateWithPythonTextService)(context, "WRITING");
    }
}
exports.WritingEvaluationService = WritingEvaluationService;
exports.writingEvaluationService = new WritingEvaluationService();
