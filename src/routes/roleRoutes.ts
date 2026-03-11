import { Router } from "express";
import { RoleController } from "../controllers/RoleController";

const router = Router();

router.post("/create", RoleController.createRole);
router.get("/", RoleController.getAllRoles);
router.put("/:id", RoleController.updateRole);

export default router;