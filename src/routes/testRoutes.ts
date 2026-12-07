import { Router } from "express";
import { TestController } from "../controllers/TestController";
import { authenticateJWT } from "../middleware/authMiddleware";
import { authorizeRoles } from "../middleware/roleMiddleware";

const router = Router();
const controller = new TestController();

router.post("/start-test",authenticateJWT,authorizeRoles(["CANDIDAT"]), controller.startTest);
router.get("/my-sessions", authenticateJWT, authorizeRoles(["CANDIDAT"]), controller.getTestsByCandidat);
router.get("/profile", authenticateJWT, authorizeRoles(["CANDIDAT"]), controller.getCandidateProfile);
// Legacy CECRL route used by the current frontend (unchanged response format).
router.get("/questions/:sessionId", authenticateJWT, authorizeRoles(["CANDIDAT"]), controller.getQuestions);
router.get("/sessions/:sessionId/questions", authenticateJWT, authorizeRoles(["CANDIDAT"]), controller.getCecrlSessionQuestions);
router.post("/submit", authenticateJWT, authorizeRoles(["CANDIDAT"]), controller.submit);
router.get("/sessions/:sessionId/status", authenticateJWT, authorizeRoles(["CANDIDAT"]), controller.getSessionStatus);
router.post("/sessions/:sessionId/progress", authenticateJWT, authorizeRoles(["CANDIDAT"]), controller.saveSessionProgress);
router.post("/sessions/:sessionId/abandon", authenticateJWT, authorizeRoles(["CANDIDAT"]), controller.abandonSession);

export default router;