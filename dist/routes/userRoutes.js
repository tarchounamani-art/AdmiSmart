"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const UserController_1 = require("../controllers/UserController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const roleMiddleware_1 = require("../middleware/roleMiddleware");
const router = (0, express_1.Router)();
/*
router.post("/create", UserController.createUser);
router.get("/", authorizeRoles("admin"), UserController.getAllUsers);
router.get("/role/:id", authorizeRoles("admin"), UserController.getAllUsersByRole);
router.get("/:id", UserController.getUserById);
router.patch("/:id", UserController.updateUser);
*/
router.post("/create", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["ADMIN", "CANDIDAT"]), UserController_1.UserController.createUser);
router.get("/profile", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["CANDIDAT"]), UserController_1.UserController.getCandidateProfile);
router.get("/", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["ADMIN", "CANDIDAT"]), UserController_1.UserController.getAllUsers);
router.get("/role/:id", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["ADMIN"]), UserController_1.UserController.getAllUsersByRole);
router.get("/:id", authMiddleware_1.authenticateJWT, UserController_1.UserController.getUserById);
router.patch("/:id", authMiddleware_1.authenticateJWT, 
// authorizeRoles(["ADMIN"]),
UserController_1.UserController.updateUser);
exports.default = router;
