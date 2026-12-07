import { Router } from "express";
import { ProgramController } from "../controllers/ProgramController";
import { authenticateJWT } from "../middleware/authMiddleware";
import { authorizeRoles } from "../middleware/roleMiddleware";

const router = Router();
const controller = new ProgramController();

router.post(
    "/create",
    authenticateJWT,
    authorizeRoles(["ADMIN"]),
    controller.createProgram
);

router.get(
    "/",
    authenticateJWT,
    authorizeRoles(["ADMIN", "CANDIDAT"]),
    controller.getAllPrograms
);

router.get(
    "/by-name",
    authenticateJWT,
    authorizeRoles(["ADMIN", "CANDIDAT"]),
    controller.getProgramByName
);

router.get(
    "/:id/dimensions",
    authenticateJWT,
    authorizeRoles(["ADMIN", "CANDIDAT"]),
    controller.getAllDimensionsForProgram
);

router.get(
    "/:id",
    authenticateJWT,
    authorizeRoles(["ADMIN", "CANDIDAT"]),
    controller.getProgramById
);

router.patch(
    "/:id",
    authenticateJWT,
    authorizeRoles(["ADMIN"]),
    controller.updateProgram
);

router.delete(
    "/:id",
    authenticateJWT,
    authorizeRoles(["ADMIN"]),
    controller.deleteProgram
);

export default router;
