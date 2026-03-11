import { Router } from "express";
import { AuthController } from "../controllers/authController";

const router = Router();

// Login route
router.post("/login", AuthController.login);

// Optional: register route
router.post("/register", AuthController.register);

// Optional: logout route
router.post("/logout", AuthController.logout);

export default router;