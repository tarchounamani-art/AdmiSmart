import { Router } from "express";
import { CriterionController } from "../controllers/CriterionController";
import { authenticateJWT } from "../middleware/authMiddleware";
import { authorizeRoles } from "../middleware/roleMiddleware";

const router = Router();
const controller = new CriterionController();

router.post(
    "/create",
    authenticateJWT,
    authorizeRoles(["ADMIN"]),
    controller.createCriterion
);

router.get(
    "/",
    authenticateJWT,
    authorizeRoles(["ADMIN", "CANDIDAT"]),
    controller.getAllCriteria
);

router.get(
    "/by-name",
    authenticateJWT,
    authorizeRoles(["ADMIN", "CANDIDAT"]),
    controller.getCriterionByName
);

router.get(
    "/:id/program-dimensions",
    authenticateJWT,
    authorizeRoles(["ADMIN", "CANDIDAT"]),
    controller.getProgramDimensionsForCriterion
);

router.get(
    "/:id",
    authenticateJWT,
    authorizeRoles(["ADMIN", "CANDIDAT"]),
    controller.getCriterionById
);

router.patch(
    "/:id",
    authenticateJWT,
    authorizeRoles(["ADMIN"]),
    controller.updateCriterion
);

router.delete(
    "/:id",
    authenticateJWT,
    authorizeRoles(["ADMIN"]),
    controller.deleteCriterion
);

export default router;
