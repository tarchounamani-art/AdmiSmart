import { Router } from "express";
import { RubricCriterionController } from "../controllers/RubricCriterionController";

const router = Router();

router.post("/create", RubricCriterionController.createRubricCriterion);
router.get("/", RubricCriterionController.getAllRubricCriteria);
router.get("/by-name", RubricCriterionController.getRubricCriterionByName);
router.get("/:id", RubricCriterionController.getRubricCriterionById);
router.put("/:id", RubricCriterionController.updateRubricCriterion);
router.delete("/:id", RubricCriterionController.deleteRubricCriterion);

export default router;
