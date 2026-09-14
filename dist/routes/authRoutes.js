"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authController_1 = require("../controllers/authController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const passport_1 = __importDefault(require("../entity/passport"));
const router = (0, express_1.Router)();
// Step 1: Start Google OAuth , redirect user to Google's consent screen
router.get("/sso/google", passport_1.default.authenticate("google", { scope: ["profile", "email"], session: false }));
// Step 2: Handle Google callback
router.get("/sso/google/callback", passport_1.default.authenticate("google", { session: false, failureRedirect: "/login" }), authController_1.AuthController.googleCallback // <-- call your controller function here
);
// Login route
router.post("/login", authController_1.AuthController.login);
// Optional: register route
router.post("/register", authController_1.AuthController.register);
// Optional: logout route
router.post("/logout", authController_1.AuthController.logout);
router.get("/me", authMiddleware_1.authenticateJWT, authController_1.AuthController.me);
router.post("/request-otp", authController_1.AuthController.requestOtp);
router.post("/verify-otp", authController_1.AuthController.verifyOtp);
exports.default = router;
