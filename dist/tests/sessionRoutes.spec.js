"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const sessionRoutes_1 = __importDefault(require("../routes/sessionRoutes"));
if (!sessionRoutes_1.default) {
    throw new Error("Session routes are not configured");
}
console.log("session route loaded");
