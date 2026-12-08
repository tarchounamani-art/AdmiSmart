"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const TestController_1 = require("../controllers/TestController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const roleMiddleware_1 = require("../middleware/roleMiddleware");
const candidateAnswerMediaUpload_1 = require("../middleware/candidateAnswerMediaUpload");
// MAIN_TEST routes (mounted on /AdmiSmart/main-test). Starting a MAIN_TEST still uses
// POST /AdmiSmart/test_CECRL/start-test with testCategory = "MAIN_TEST".
const router = (0, express_1.Router)();
const controller = new TestController_1.TestController();
router.get("/sessions/:sessionId/questions", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["CANDIDAT"]), controller.getMainTestSessionQuestions);
router.get("/sessions/:sessionId/status", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["CANDIDAT"]), controller.getSessionStatus);
router.post("/sessions/:sessionId/progress", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["CANDIDAT"]), controller.saveSessionProgress);
router.post("/sessions/:sessionId/abandon", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["CANDIDAT"]), controller.abandonSession);
router.post("/sessions/:sessionId/submit", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["CANDIDAT"]), controller.completeMainTestSession);
router.post("/sessions/:id/evaluate", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["CANDIDAT"]), controller.evaluateMainTestSession);
router.get("/sessions/:id/evaluation", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["CANDIDAT", "JURY", "ADMIN"]), controller.getMainTestEvaluation);
router.post("/sessions/:id/evaluation/retry", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["CANDIDAT"]), controller.retryMainTestEvaluation);
router.post("/sessions/:id/evaluation/jury", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["JURY", "ADMIN"]), controller.submitMainTestJuryEvaluation);
router.post("/sessions/:sessionId/questions/:sessionQuestionId/transcription/retry", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["CANDIDAT"]), controller.retryMainTestSessionQuestionTranscription);
router.post("/sessions/:sessionId/questions/:sessionQuestionId/evaluate", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["CANDIDAT"]), controller.evaluateMainTestSessionQuestionMedia);
router.post("/sessions/:sessionId/questions/:sessionQuestionId/media", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["CANDIDAT"]), candidateAnswerMediaUpload_1.candidateAnswerMediaUpload, controller.uploadMainTestSessionQuestionMedia);
router.get("/sessions/:sessionId/questions/:sessionQuestionId/media", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["CANDIDAT", "JURY", "ADMIN"]), controller.getMainTestSessionQuestionMedia);
exports.default = router;
