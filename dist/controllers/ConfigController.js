"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConfigController = void 0;
const userService_1 = require("../services/userService");
const ConfigService_1 = require("../services/ConfigService");
class ConfigController {
    async createConfig(req, res) {
        const tokenPayload = req.user;
        if (!tokenPayload) {
            return res.status(401).json({ error: "Unauthorized" });
        }
        const user = await userService_1.UserService.getUserByID(tokenPayload.userId);
        if (!user) {
            return res.status(401).json({ error: "user not found" });
        }
        try {
            const config = await ConfigService_1.configService.createConfig(tokenPayload, req.body);
            return res.json({ message: "Config created", config });
        }
        catch (err) {
            console.log("errr", err);
            return res.status(500).json({ error: err.message });
        }
    }
}
exports.ConfigController = ConfigController;
