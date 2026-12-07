"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const TestController_1 = require("../controllers/TestController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const roleMiddleware_1 = require("../middleware/roleMiddleware");
const router = (0, express_1.Router)();
const controller = new TestController_1.TestController();
router.post("/start-test", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["CANDIDAT"]), controller.startTest);
router.get("/my-sessions", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["CANDIDAT"]), controller.getTestsByCandidat);
router.get("/profile", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["CANDIDAT"]), controller.getCandidateProfile);
// Legacy CECRL route used by the current frontend (unchanged response format).
router.get("/questions/:sessionId", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["CANDIDAT"]), controller.getQuestions);
router.get("/sessions/:sessionId/questions", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["CANDIDAT"]), controller.getCecrlSessionQuestions);
router.post("/submit", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["CANDIDAT"]), controller.submit);
router.get("/sessions/:sessionId/status", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["CANDIDAT"]), controller.getSessionStatus);
router.post("/sessions/:sessionId/progress", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["CANDIDAT"]), controller.saveSessionProgress);
router.post("/sessions/:sessionId/abandon", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["CANDIDAT"]), controller.abandonSession);
exports.default = router;
