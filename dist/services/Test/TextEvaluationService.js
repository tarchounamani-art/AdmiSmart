"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.textEvaluationService = exports.TextEvaluationService = void 0;
const PythonTextEvaluationClient_1 = require("./PythonTextEvaluationClient");
class TextEvaluationService {
    evaluate(sessionQuestion, answer, language, programSnapshot, criterionIds) {
        const context = {
            sessionQuestion,
            answer,
            language,
            programSnapshot,
            criterionIds,
        };
        return (0, PythonTextEvaluationClient_1.evaluateWithPythonTextService)(context, "QROC");
    }
}
exports.TextEvaluationService = TextEvaluationService;
exports.textEvaluationService = new TextEvaluationService();
