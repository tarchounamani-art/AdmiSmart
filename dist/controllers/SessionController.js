"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SessionController = void 0;
const TestService_1 = require("../services/Test/TestService");
const userService_1 = require("../services/userService");
const TestCategory_1 = require("../enums/TestCategory");
const service = new TestService_1.TestService();
class SessionController {
    async getMySessions(req, res) {
        const payload = req.user;
        if (!payload) {
            return res.status(401).json({ error: "Unauthorized" });
        }
        try {
            const user = await userService_1.UserService.getUserByID(payload.userId);
            if (!user) {
                return res.status(404).json({ error: "User not found" });
            }
            const categoryParam = req.query.category;
            const category = categoryParam ? categoryParam : undefined;
            if (category && !Object.values(TestCategory_1.TestCategory).includes(category)) {
                return res.status(400).json({ error: "Invalid test category" });
            }
            const sessions = await service.getSessionsByCandidate(user.userId, category);
            res.json(sessions);
        }
        catch (err) {
            res.status(400).json({ error: err.message });
        }
    }
    async getSessionById(req, res) {
        try {
            const session = await service.getSessionById(Number(req.params.id));
            res.json(session);
        }
        catch (err) {
            const status = err.message === "Session not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }
    async getSessionQuestions(req, res) {
        try {
            const questions = await service.getQuestions(Number(req.params.id));
            res.json(questions);
        }
        catch (err) {
            const status = err.message === "Session not found" ? 404 : 400;
            res.status(status).json({ error: err.message });
        }
    }
}
exports.SessionController = SessionController;
