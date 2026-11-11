import { Router } from "express";
import { ConfigMainController } from "../controllers/ConfigMainController";
import { authenticateJWT } from "../middleware/authMiddleware";
import { authorizeRoles } from "../middleware/roleMiddleware";

const router = Router();
const controller = new ConfigMainController();

router.post("/create", authenticateJWT, authorizeRoles(["CANDIDAT"]), controller.createConfigMain);
router.get("/all", controller.getAllConfigMain);
router.get("/active", controller.getActiveConfigMain);
router.patch("/:id/activate", controller.setActiveConfigMain);

export default router;
