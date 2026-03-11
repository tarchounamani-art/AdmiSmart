import { Router } from "express";
import { UserController } from "../controllers/UserController";
import { authenticateJWT } from "../middleware/authMiddleware";
import { authorizeRoles } from "../middleware/roleMiddleware";

const router = Router();

/*
router.post("/create", UserController.createUser);
router.get("/", authorizeRoles("admin"), UserController.getAllUsers);
router.get("/role/:id", authorizeRoles("admin"), UserController.getAllUsersByRole);
router.get("/:id", UserController.getUserById);
router.patch("/:id", UserController.updateUser);
*/

router.post("/create",
    authenticateJWT,
    authorizeRoles("admin", "candidat"), 
    UserController.createUser);

router.get(
  "/",
  authenticateJWT,
  authorizeRoles("admin", "candidat"),
  UserController.getAllUsers
);
router.get(
    "/role/:id", 
    authenticateJWT,
    authorizeRoles("admin"),
     UserController.getAllUsersByRole);

router.get(
  "/:id",
  authenticateJWT,
  UserController.getUserById
);

router.patch(
  "/:id",
  authenticateJWT,
 // authorizeRoles("admin"),
  UserController.updateUser
);


export default router;


