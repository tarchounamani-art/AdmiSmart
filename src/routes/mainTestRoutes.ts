import { Router } from "express";
import { TestController } from "../controllers/TestController";
import { authenticateJWT } from "../middleware/authMiddleware";
import { authorizeRoles } from "../middleware/roleMiddleware";

// MAIN_TEST routes (mounted on /AdmiSmart/main-test). Starting a MAIN_TEST still uses
// POST /AdmiSmart/test_CECRL/start-test with testCategory = "MAIN_TEST".
const router = Router();
const controller = new TestController();

router.get("/sessions/:sessionId/questions", authenticateJWT, authorizeRoles(["CANDIDAT"]), controller.getMainTestSessionQuestions);

export default router;
