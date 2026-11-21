import { Router } from "express";
import { ConfigService } from "../services/ConfigService";
import { AppDataSource } from "../data-source";
import { authenticateJWT } from "../middleware/authMiddleware";
import { authorizeRoles } from "../middleware/roleMiddleware";

const router = Router();
const configService = new ConfigService(AppDataSource);



// ✅ Create a new test config
router.post("/", authenticateJWT, authorizeRoles(["ADMIN"]), async (req, res) => {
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
    const { language } = req.body;
    const config = await configService.getActiveConfig(language);
    if (!config) return res.status(404).json({ message: "No active config" });
    res.json(config);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// ✅ Activate/deactivate a config
router.patch("/config/:id/activate", async (req, res) => {
  const configId = Number(req.params.id);
  const { isActive } = req.body as { isActive?: unknown };

  if (!Number.isInteger(configId) || configId <= 0) {
    return res.status(400).json({ error: "Invalid config id" });
  }
  if (typeof isActive !== "boolean") {
    return res.status(400).json({ error: "isActive must be a boolean" });
  }

  try {
    const result = await configService.setActive(configId, isActive);

    if (result === "not-found") {
      return res.status(404).json({ error: "Config not found" });
    }
    if (result === "last-active") {
      return res.status(409).json({ error: "Each language must have an active config" });
    }

    res.json({ message: `Config ${isActive ? "activated" : "deactivated"}` });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unable to update config status";
    res.status(500).json({ error: message });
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