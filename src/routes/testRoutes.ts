import { Router } from "express";
import { TestController } from "../controllers/TestController";
import { authenticateJWT } from "../middleware/authMiddleware";
import { authorizeRoles } from "../middleware/roleMiddleware";

const router = Router();
const controller = new TestController();

router.post("/start-test",authenticateJWT,authorizeRoles(["CANDIDAT"]), controller.startTest);
router.get("/my-sessions", authenticateJWT, authorizeRoles(["CANDIDAT"]), controller.getTestsByCandidat);
router.get("/questions/:sessionId", authenticateJWT, authorizeRoles(["CANDIDAT"]), controller.getQuestions);
router.post("/submit", authenticateJWT, authorizeRoles(["CANDIDAT"]), controller.submit);

export default router;