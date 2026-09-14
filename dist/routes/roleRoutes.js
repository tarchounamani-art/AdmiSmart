"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const RoleController_1 = require("../controllers/RoleController");
const router = (0, express_1.Router)();
router.post("/create", RoleController_1.RoleController.createRole);
router.get("/", RoleController_1.RoleController.getAllRoles);
router.put("/:id", RoleController_1.RoleController.updateRole);
exports.default = router;
