"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConfigMainController = void 0;
const userService_1 = require("../services/userService");
const ConfigMainService_1 = require("../services/ConfigMainService");
class ConfigMainController {
    async createConfigMain(req, res) {
        const tokenPayload = req.user;
        if (!tokenPayload) {
            return res.status(401).json({ error: "Unauthorized" });
        }
        const user = await userService_1.UserService.getUserByID(tokenPayload.userId);
        if (!user) {
            return res.status(401).json({ error: "user not found" });
        }
        try {
            const configMain = await ConfigMainService_1.configMainService.createMainConfig(tokenPayload, req.body);
            return res.json({ message: "Main config created", configMain });
        }
        catch (err) {
            return res.status(500).json({ error: err.message });
        }
    }
    async getAllConfigMain(_req, res) {
        try {
            const configs = await ConfigMainService_1.configMainService.getAllMainConfigs();
            return res.json(configs);
        }
        catch (err) {
            return res.status(500).json({ error: err.message });
        }
    }
    async getActiveConfigMain(_req, res) {
        try {
            const config = await ConfigMainService_1.configMainService.getActiveMainConfig();
            if (!config) {
                return res.status(404).json({ message: "No active main config" });
            }
            return res.json(config);
        }
        catch (err) {
            return res.status(500).json({ error: err.message });
        }
    }
    async setActiveConfigMain(req, res) {
        try {
            const { id } = req.params;
            const { isActive } = req.body;
            await ConfigMainService_1.configMainService.setMainConfigActive(Number(id), isActive);
            return res.json({ message: `Main config ${isActive ? "activated" : "deactivated"}` });
        }
        catch (err) {
            return res.status(500).json({ error: err.message });
        }
    }
}
exports.ConfigMainController = ConfigMainController;
