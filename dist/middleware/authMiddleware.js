"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticateJWT = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const authenticateJWT = async (req, res, next) => {
    //const authHeader = req.headers.authorization;
    const token = req.cookies.token;
    if (!token)
        return res.status(401).json({ message: "Token required" });
    try {
        // 1) Verify JWT
        const decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET || "default_secret");
        const rawUserId = decoded.userId ?? decoded.id ?? decoded.sub;
        const userId = Number(rawUserId);
        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(401).json({ message: "Invalid authenticated user" });
        }
        req.user = { ...decoded, userId, role: String(decoded.role ?? "") };
        next();
    }
    catch (err) {
        return res.status(403).json({ message: "Invalid or expired token" });
    }
};
exports.authenticateJWT = authenticateJWT;
