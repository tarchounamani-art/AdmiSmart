"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TestController = void 0;
const TestService_1 = require("../services/Test/TestService");
const userService_1 = require("../services/userService");
const HttpError_1 = require("../utils/HttpError");
const CandidateAnswerMediaService_1 = require("../services/Test/CandidateAnswerMediaService");
const service = new TestService_1.TestService();
/** HttpError keeps its status; any other error keeps the previous behaviour (400). */
const sendError = (res, err, fallbackStatus = 400) => res.status(err instanceof HttpError_1.HttpError ? err.status : fallbackStatus).json({ error: err?.message ?? "Unexpected error" });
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
            sendError(res, err);
        }
    }
    async getCandidateProfile(req, res) {
        const userId = req.user?.userId;
        if (!userId)
            return res.status(401).json({ error: "Unauthorized" });
        try {
            return res.json(await service.getCandidateProfile(userId));
        }
        catch (err) {
            return res.status(500).json({ error: err.message ?? "Failed to fetch candidate profile" });
        }
    }
    async getTestsByCandidat(req, res) {
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(401).json({ error: "Unauthorized" });
        }
        try {
            const sessions = await service.getTestsByCandidat(userId);
            return res.json(sessions);
        }
        catch (err) {
            return res.status(500).json({ error: err.message ?? "Failed to fetch candidate sessions" });
        }
    }
    // Get all questions for a session
    async getQuestions(req, res) {
        const { sessionId } = req.params;
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(401).json({ error: "Unauthorized" });
        }
        try {
            const questions = await service.getQuestions(Number(sessionId), userId);
            return res.json(questions);
        }
        catch (err) {
            return res.status(400).json({ error: err.message });
        }
    }
    // GET /AdmiSmart/test_CECRL/sessions/:sessionId/questions
    async getCecrlSessionQuestions(req, res) {
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(401).json({ error: "Unauthorized" });
        }
        try {
            return res.json(await service.getCecrlSessionQuestions(Number(req.params.sessionId), userId));
        }
        catch (err) {
            return sendError(res, err, 500);
        }
    }
    // GET /AdmiSmart/main-test/sessions/:sessionId/questions
    async getMainTestSessionQuestions(req, res) {
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(401).json({ error: "Unauthorized" });
        }
        try {
            return res.json(await service.getMainTestSessionQuestions(Number(req.params.sessionId), userId));
        }
        catch (err) {
            return sendError(res, err, 500);
        }
    }
    async getSessionStatus(req, res) {
        const userId = req.user?.userId;
        if (!userId)
            return res.status(401).json({ error: "Unauthorized" });
        try {
            const session = await service.getSessionStatus(Number(req.params.sessionId), userId);
            return res.json(session);
        }
        catch (err) {
            return sendError(res, err, 500);
        }
    }
    async saveSessionProgress(req, res) {
        const userId = req.user?.userId;
        if (!userId)
            return res.status(401).json({ error: "Unauthorized" });
        try {
            const result = await service.saveSessionProgress(Number(req.params.sessionId), userId, Array.isArray(req.body.answers) ? req.body.answers : []);
            return res.json(result);
        }
        catch (err) {
            return sendError(res, err, 400);
        }
    }
    async abandonSession(req, res) {
        const userId = req.user?.userId;
        if (!userId)
            return res.status(401).json({ error: "Unauthorized" });
        try {
            const result = await service.abandonSession(Number(req.params.sessionId), userId, Array.isArray(req.body.answers) ? req.body.answers : []);
            return res.json(result);
        }
        catch (err) {
            return sendError(res, err, 400);
        }
    }
    async completeMainTestSession(req, res) {
        const userId = req.user?.userId;
        if (!userId)
            return res.status(401).json({ error: "Unauthorized" });
        try {
            return res.json(await service.completeMainTestSession(Number(req.params.sessionId), userId));
        }
        catch (error) {
            return sendError(res, error, 400);
        }
    }
    async retryMainTestSessionQuestionTranscription(req, res) {
        const userId = req.user?.userId;
        if (!userId)
            return res.status(401).json({ error: "Unauthorized" });
        try {
            return res.json(await CandidateAnswerMediaService_1.candidateAnswerMediaService.retryTranscription(Number(req.params.sessionId), Number(req.params.sessionQuestionId), userId));
        }
        catch (error) {
            if (error instanceof HttpError_1.HttpError) {
                return res.status(error.status).json({ error: error.message });
            }
            return res.status(500).json({ error: "Unable to retry transcription" });
        }
    }
    async uploadMainTestSessionQuestionMedia(req, res) {
        const userId = req.user?.userId;
        if (!userId)
            return res.status(401).json({ error: "Unauthorized" });
        try {
            const result = await CandidateAnswerMediaService_1.candidateAnswerMediaService.upload(Number(req.params.sessionId), Number(req.params.sessionQuestionId), userId, req.file, {
                mediaType: req.body?.mediaType,
                mediaDuration: req.body?.mediaDuration,
            });
            return res.status(201).json(result);
        }
        catch (error) {
            if (error instanceof HttpError_1.HttpError) {
                return res.status(error.status).json({ error: error.message });
            }
            console.error("Candidate media upload failed:", error);
            return res.status(500).json({ error: "Unable to store the media recording" });
        }
    }
    async getMainTestSessionQuestionMedia(req, res) {
        const userId = req.user?.userId;
        if (!userId)
            return res.status(401).json({ error: "Unauthorized" });
        try {
            const media = await CandidateAnswerMediaService_1.candidateAnswerMediaService.getForCandidate(Number(req.params.sessionId), Number(req.params.sessionQuestionId), userId);
            res.setHeader("Content-Type", media.mimeType);
            res.setHeader("Content-Disposition", "inline; filename=recording");
            res.setHeader("Cache-Control", "private, no-store");
            res.setHeader("X-Content-Type-Options", "nosniff");
            return res.sendFile(media.filePath, (error) => {
                if (!error)
                    return;
                if (res.headersSent) {
                    res.destroy(error);
                    return;
                }
                console.error("Candidate media playback failed:", error);
                res.status(500).json({ error: "Unable to play the media recording" });
            });
        }
        catch (error) {
            if (error instanceof HttpError_1.HttpError) {
                return res.status(error.status).json({ error: error.message });
            }
            console.error("Candidate media retrieval failed:", error);
            return res.status(500).json({ error: "Unable to retrieve the media recording" });
        }
    }
    // ✅ Submit all answers at once
    async submit(req, res) {
        const { sessionId, answers } = req.body;
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(401).json({ error: "Unauthorized" });
        }
        if (!Number.isInteger(Number(sessionId)) || !Array.isArray(answers) || answers.length === 0) {
            return res.status(400).json({ error: "A valid session and answers are required" });
        }
        try {
            const result = await service.submitTest(Number(sessionId), answers, userId);
            return res.json(result);
        }
        catch (err) {
            return res.status(400).json({ error: err.message });
        }
    }
}
exports.TestController = TestController;
