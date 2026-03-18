import { Router } from "express";
import { AuthController } from "../controllers/authController";
import { authenticateJWT } from "../middleware/authMiddleware";
import passport from "../entity/passport";



const router = Router();

// Step 1: Start Google OAuth , redirect user to Google's consent screen
router.get(
  "/sso/google",
  passport.authenticate("google", { scope: ["profile", "email"], session: false })
);

// Step 2: Handle Google callback
router.get(
  "/sso/google/callback",
  passport.authenticate("google", { session: false, failureRedirect: "/login" }),
  AuthController.googleCallback // <-- call your controller function here
);

// Login route
router.post("/login", AuthController.login);

// Optional: register route
router.post("/register", AuthController.register);

// Optional: logout route
router.post("/logout", AuthController.logout);

router.get("/me", authenticateJWT, AuthController.me);

router.post("/request-otp", AuthController.requestOtp);
router.post("/verify-otp", AuthController.verifyOtp);






export default router;

