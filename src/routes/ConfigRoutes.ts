import { Router } from "express";
import { ConfigService } from "../services/ConfigService";
import { AppDataSource } from "../data-source";
import { authenticateJWT } from "../middleware/authMiddleware";
import { authorizeRoles } from "../middleware/roleMiddleware";

const router = Router();
const configService = new ConfigService(AppDataSource);



// ✅ Create a new test config
router.post("/", authenticateJWT, authorizeRoles(["CANDIDAT"]), async (req, res) => {
  try {
    const tokenPayload = req.user;
    const config = await configService.createConfig(tokenPayload, req.body);
    res.json({ message: "Config created", config });
  } catch (err: any) {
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
    if (!config) return res.status(404).json({ message: "No active config" });
    res.json(config);
  } catch (err: any) {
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
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});



router.get("/debug-auth", authenticateJWT, (req: any, res) => {
  res.json({
    cookiesTokenExists: !!req.cookies?.token,
    reqUser: req.user ?? null,
    reqUserType: typeof req.user,
  });
});

export default router;