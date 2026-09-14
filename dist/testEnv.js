"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
try {
    const envPath = path_1.default.resolve(__dirname, "../.env");
    console.log("Loading .env from:", envPath);
    const result = dotenv_1.default.config({
        path: envPath,
        override: true,
    });
    if (result.error) {
        console.error("❌ Error loading .env file:", result.error);
    }
    else {
        console.log("✅ .env loaded successfully");
    }
    console.log("DB_HOST:", process.env.DB_HOST);
    console.log("DB_USER:", process.env.DB_USER);
    console.log("DB_PASSWORD:", process.env.DB_PASSWORD);
    console.log("DB_NAME:", process.env.DB_NAME);
    if (!process.env.DB_USER || !process.env.DB_PASSWORD) {
        console.warn("⚠️ Some DB environment variables are missing!");
    }
}
catch (err) {
    console.error("🚨 Unexpected error while loading environment variables:", err);
}
