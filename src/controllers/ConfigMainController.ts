import { Request, Response } from "express";
import { UserService } from "../services/userService";
import { configMainService } from "../services/ConfigMainService";

export class ConfigMainController {
    async createConfigMain(req: Request, res: Response) {
        const tokenPayload = req.user as any;

        if (!tokenPayload) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        const user = await UserService.getUserByID(tokenPayload.userId);
        if (!user) {
            return res.status(401).json({ error: "user not found" });
        }

        try {
            const configMain = await configMainService.createMainConfig(tokenPayload, req.body);
            return res.json({ message: "Main config created", configMain });
        } catch (err: any) {
            return res.status(500).json({ error: err.message });
        }
    }

    async getAllConfigMain(_req: Request, res: Response) {
        try {
            const configs = await configMainService.getAllMainConfigs();
            return res.json(configs);
        } catch (err: any) {
            return res.status(500).json({ error: err.message });
        }
    }

    async getActiveConfigMain(_req: Request, res: Response) {
        try {
            const config = await configMainService.getActiveMainConfig();
            if (!config) {
                return res.status(404).json({ message: "No active main config" });
            }
            return res.json(config);
        } catch (err: any) {
            return res.status(500).json({ error: err.message });
        }
    }

    async setActiveConfigMain(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { isActive } = req.body;
            await configMainService.setMainConfigActive(Number(id), isActive);
            return res.json({ message: `Main config ${isActive ? "activated" : "deactivated"}` });
        } catch (err: any) {
            return res.status(500).json({ error: err.message });
        }
    }
}
