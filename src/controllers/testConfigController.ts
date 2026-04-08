/*import { Request, Response } from "express";
import { UserService } from "../services/userService";



export class TestLanguageController {
  async createConfig(req: Request, res: Response) {
    const tokenPayload = req.user;
/*
    if (!tokenPayload) {
      return res.status(401).json({ error: "Unauthorized" });
    }

   // const user = await UserService.getUserByID(tokenPayload.userId);
    if (!user) {
      return res.status(401).json({ error: "user not found" });
    }

    try {
      const config = await configService.createConfig(tokenPayload, req.body);
      return res.json({ message: "Config created", config });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  }
    
}

*/