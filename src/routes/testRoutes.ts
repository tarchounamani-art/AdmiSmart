import { Router } from "express";
import { TestController } from "../controllers/TestController";
import { authenticateJWT } from "../middleware/authMiddleware";
import { authorizeRoles } from "../middleware/roleMiddleware";

const router = Router();
const controller = new TestController();

router.post("/start-test",authenticateJWT,authorizeRoles(["CANDIDAT"]), controller.startTest);
router.get("/questions/:sessionId", controller.getQuestions);
router.post("/submit", controller.submit);

export default router;