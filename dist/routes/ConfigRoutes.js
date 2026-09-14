"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const ConfigService_1 = require("../services/ConfigService");
const data_source_1 = require("../data-source");
const authMiddleware_1 = require("../middleware/authMiddleware");
const roleMiddleware_1 = require("../middleware/roleMiddleware");
const router = (0, express_1.Router)();
const configService = new ConfigService_1.ConfigService(data_source_1.AppDataSource);
// ✅ Create a new test config
router.post("/", authMiddleware_1.authenticateJWT, (0, roleMiddleware_1.authorizeRoles)(["CANDIDAT"]), async (req, res) => {
    try {
        const tokenPayload = req.user;
        const config = await configService.createConfig(tokenPayload, req.body);
        res.json({ message: "Config created", config });
    }
    catch (err) {
        res.status(400).json({ error: err.message });
    }
});
// ✅ Get all configs
router.get("/all", async (_req, res) => {
    const configs = await configService.getAllConfigs();
    res.json(configs);
});
// ✅ Get active config by language
router.post("/active", async (req, res) => {
    try {
        const { language, testCategory } = req.body;
        const config = await configService.getActiveConfig(language, testCategory);
        if (!config)
            return res.status(404).json({ message: "No active config" });
        res.json(config);
    }
    catch (err) {
        res.status(400).json({ error: err.message });
    }
});
// ✅ Activate/deactivate a config
router.patch("/config/:id/activate", async (req, res) => {
    try {
        const { id } = req.params;
        const { isActive } = req.body;
        await configService.setActive(Number(id), isActive);
        res.json({ message: `Config ${isActive ? "activated" : "deactivated"}` });
    }
    catch (err) {
        res.status(400).json({ error: err.message });
    }
});
router.get("/debug-auth", authMiddleware_1.authenticateJWT, (req, res) => {
    res.json({
        cookiesTokenExists: !!req.cookies?.token,
        reqUser: req.user ?? null,
        reqUserType: typeof req.user,
    });
});
exports.default = router;
