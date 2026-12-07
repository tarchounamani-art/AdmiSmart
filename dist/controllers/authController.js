"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthController = void 0;
const userService_1 = require("../services/userService");
const jwt = __importStar(require("jsonwebtoken"));
const bcrypt = __importStar(require("bcrypt"));
const mailer_1 = require("../utils/mailer");
const otpService_1 = require("../services/otpService");
class AuthController {
    static generateJwt(user) {
        return jwt.sign({ userId: user.userId, role: user.role?.name }, process.env.JWT_SECRET || "default_secret", { expiresIn: "1h" });
    }
    static async me(req, res) {
        try {
            res.json({ user: req.user });
        }
        catch (error) {
            res.status(401).json({ message: "Not authenticated" });
        }
    }
    static async requestOtp(req, res) {
        try {
            const { email } = req.body;
            if (!email)
                return res.status(400).json({ message: "Email is required" });
            const user = await userService_1.UserService.getUserByEmail(email);
            if (!user)
                return res.status(404).json({ message: "User not found" });
            const otp = otpService_1.OtpService.generateOtp();
            await otpService_1.OtpService.saveOtp(email, otp);
            await (0, mailer_1.sendOtpEmail)(email, otp);
            res.json({ message: "OTP sent" });
        }
        catch (err) {
            res.status(500).json({ message: err.message });
        }
    }
    static async verifyOtp(req, res) {
        try {
            const { email, otp } = req.body;
            await otpService_1.OtpService.verifyOtp(email, otp);
            const user = await userService_1.UserService.getUserByEmail(email);
            if (!user) {
                return res.status(404).json({ message: "User not found" });
            }
            const token = _a.generateJwt(user);
            res.json({ user, token });
        }
        catch (err) {
            res.status(400).json({ message: err.message });
        }
    }
    static async googleCallback(req, res) {
        try {
            const user = req.user; // passport attaches user
            if (!user) {
                return res.redirect("http://localhost:5173/AdmiSmart/login?error=auth_failed");
            }
            // Generate JWT
            const token = _a.generateJwt(user);
            // Set cookie
            res.cookie("token", token, { httpOnly: true, secure: false });
            // (set secure: true in production with HTTPS)
            // Redirect to frontend dashboard
            // res.redirect("http://localhost:5173/AdmiSmart/register"); //temporary path for testing
            // ✅ Fix 2: Pass token in URL so frontend can store it
            res.redirect(`http://localhost:5173/AdmiSmart/login?token=${token}`);
        }
        catch (error) {
            console.error(error);
            //res.redirect("/login");
            res.redirect("http://localhost:5173/AdmiSmart/login?error=server_error");
        }
    }
}
exports.AuthController = AuthController;
_a = AuthController;
AuthController.register = async (req, res) => {
    try {
        const { first_name, last_name, email, password, phone, roleName } = req.body;
        // Accept both camelCase and snake_case from the client
        const userData = {
            first_name: first_name,
            last_name: last_name,
            email,
            password,
            phone
        };
        console.log("Request body:", req.body);
        console.log("Registration error for userData.first_name:", req.body.first_name + "   firstName   " + req.body.firstName);
        // Basic server-side validation
        if (!userData.first_name || !userData.last_name || !userData.email || !userData.password) {
            return res.status(400).json({ message: "first_name, last_name, email and password are required" });
        }
        // Use the service's register method (handles default role + password hash)
        const user = await userService_1.UserService.registerUser(userData, roleName);
        res.status(201).json(user);
    }
    catch (err) {
        res.status(500).json({ message: err.message });
    }
};
AuthController.login = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }
        // Use UserService to find the user by email
        const user = await userService_1.UserService.getUserByEmail(email, true); // include password
        if (!user)
            return res.status(404).json({ message: "User not found" });
        // Compare hashed password
        const isMatch = await bcrypt.compare(password, user.password);
        console.log("Plain password:", password);
        console.log("Plain password hashed :", await bcrypt.hash(password, 10));
        console.log("Hashed password:", user.password);
        console.log("Password match:", isMatch);
        if (!isMatch)
            return res.status(401).json({ message: "Invalid password" });
        // Generate JWT token
        const token = _a.generateJwt(user);
        //  Store token in cookie
        res.cookie("token", token, {
            httpOnly: true,
            secure: false, // localhost
            sameSite: "lax", // allow cross-origin requests from frontend
            maxAge: 60 * 60 * 1000
        });
        res.json({ message: "Login successful", user });
    }
    catch (err) {
        res.status(500).json({ message: err.message });
    }
};
AuthController.logout = async (_req, res) => {
    res.clearCookie("token", { path: "/" });
    res.json({ message: "Logged out successfully" });
};
