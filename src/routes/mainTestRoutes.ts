import { Router } from "express";
import { TestController } from "../controllers/TestController";
import { authenticateJWT } from "../middleware/authMiddleware";
import { authorizeRoles } from "../middleware/roleMiddleware";
import { candidateAnswerMediaUpload } from "../middleware/candidateAnswerMediaUpload";

// MAIN_TEST routes (mounted on /AdmiSmart/main-test). Starting a MAIN_TEST still uses
// POST /AdmiSmart/test_CECRL/start-test with testCategory = "MAIN_TEST".
const router = Router();
const controller = new TestController();

router.get("/sessions/:sessionId/questions", authenticateJWT, authorizeRoles(["CANDIDAT"]), controller.getMainTestSessionQuestions);
router.get("/sessions/:sessionId/status", authenticateJWT, authorizeRoles(["CANDIDAT"]), controller.getSessionStatus);
router.post("/sessions/:sessionId/progress", authenticateJWT, authorizeRoles(["CANDIDAT"]), controller.saveSessionProgress);
router.post("/sessions/:sessionId/abandon", authenticateJWT, authorizeRoles(["CANDIDAT"]), controller.abandonSession);
router.post("/sessions/:sessionId/submit", authenticateJWT, authorizeRoles(["CANDIDAT"]), controller.completeMainTestSession);
router.post(
	"/sessions/:sessionId/questions/:sessionQuestionId/transcription/retry",
	authenticateJWT,
	authorizeRoles(["CANDIDAT"]),
	controller.retryMainTestSessionQuestionTranscription,
);
router.post(
	"/sessions/:sessionId/questions/:sessionQuestionId/media",
	authenticateJWT,
	authorizeRoles(["CANDIDAT"]),
	candidateAnswerMediaUpload,
	controller.uploadMainTestSessionQuestionMedia,
);
router.get(
	"/sessions/:sessionId/questions/:sessionQuestionId/media",
	authenticateJWT,
	authorizeRoles(["CANDIDAT"]),
	controller.getMainTestSessionQuestionMedia,
);

export default router;
