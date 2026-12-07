import { Router } from "express";
import { DimensionController } from "../controllers/DimensionController";
import { authenticateJWT } from "../middleware/authMiddleware";
import { authorizeRoles } from "../middleware/roleMiddleware";

const router = Router();
const controller = new DimensionController();

router.post(
    "/create",
    authenticateJWT,
    authorizeRoles(["ADMIN"]),
    controller.createDimension
);

router.get(
    "/",
    authenticateJWT,
    authorizeRoles(["ADMIN", "CANDIDAT"]),
    controller.getAllDimensions
);

router.get(
    "/by-name",
    authenticateJWT,
    authorizeRoles(["ADMIN", "CANDIDAT"]),
    controller.getDimensionByName
);

router.get(
    "/:id/programs",
    authenticateJWT,
    authorizeRoles(["ADMIN", "CANDIDAT"]),
    controller.getProgramsForDimension
);

router.get(
    "/:id",
    authenticateJWT,
    authorizeRoles(["ADMIN", "CANDIDAT"]),
    controller.getDimensionById
);

router.patch(
    "/:id",
    authenticateJWT,
    authorizeRoles(["ADMIN"]),
    controller.updateDimension
);

router.delete(
    "/:id",
    authenticateJWT,
    authorizeRoles(["ADMIN"]),
    controller.deleteDimension
);

export default router;
