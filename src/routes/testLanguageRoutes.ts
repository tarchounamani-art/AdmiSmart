import { Router } from "express";
import { TestLanguageController } from "./../controllers/TestLanguageController";
import { authenticateJWT } from "../middleware/authMiddleware";
import { authorizeRoles } from "../middleware/roleMiddleware";

const router = Router();
const controller = new TestLanguageController();

router.post("/start-test",authenticateJWT,authorizeRoles(["CANDIDAT"]), controller.startTest);
router.get("/questions/:sessionId", controller.getQuestions);
router.post("/submit", controller.submit);

export default router;