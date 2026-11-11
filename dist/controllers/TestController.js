"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TestController = void 0;
const TestService_1 = require("../services/Test/TestService");
const userService_1 = require("../services/userService");
const service = new TestService_1.TestService();
class TestController {
    // Start a new test session
    async startTest(req, res) {
        const TokenPayload = req.user;
        if (!TokenPayload) {
            return res.status(401).json({ error: "Unauthorized" });
        }
        const user = await userService_1.UserService.getUserByID(TokenPayload.userId);
        if (!user) {
            return res.status(401).json({ error: "user not found" });
        }
        const language = req.body.language;
        const testCategory = req.body.testCategory;
        const programId = req.body.programId ? Number(req.body.programId) : undefined;
        if (!language) {
            return res.status(400).json({ error: "Language is required" });
        }
        try {
            const session = await service.startTest(user.userId, language, testCategory, programId ? Number(programId) : undefined);
            res.json(session);
        }
        catch (err) {
            res.status(400).json({ error: err.message });
        }
    }
    // Get all questions for a session
    async getQuestions(req, res) {
        const { sessionId } = req.params;
        try {
            const questions = await service.getQuestions(Number(sessionId));
            res.json(questions);
        }
        catch (err) {
            res.status(400).json({ error: err.message });
        }
    }
    // ✅ Submit all answers at once
    async submit(req, res) {
        const { sessionId, answers } = req.body;
        if (!Array.isArray(answers) || answers.length === 0) {
            return res.status(400).json({ error: "No answers provided" });
        }
        try {
            const result = await service.submitTest(Number(sessionId), answers);
            res.json(result);
        }
        catch (err) {
            res.status(400).json({ error: err.message });
        }
    }
}
exports.TestController = TestController;
