"use strict";
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserController = void 0;
const data_source_1 = require("../data-source");
const userService_1 = require("../services/userService");
const User_1 = require("../entity/User");
const Role_1 = require("../entity/Role");
const Candidat_1 = require("../entity/Candidat");
const Session_1 = require("../entity/Session");
const userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
//const roleRepo = AppDataSource.getRepository(Role);
class UserController {
}
exports.UserController = UserController;
_a = UserController;
UserController.getCandidateProfile = async (req, res) => {
    const rawUserId = req.user?.userId ?? req.user?.id;
    const userId = Number(rawUserId);
    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(401).json({ error: "Invalid authenticated user" });
    }
    if (!userId)
        return res.status(401).json({ error: "Unauthorized" });
    try {
        const candidat = await data_source_1.AppDataSource.getRepository(Candidat_1.Candidat).findOne({
            where: { user: { userId } },
            relations: { user: true },
        });
        if (!candidat)
            return res.status(404).json({ error: "Candidate profile not found" });
        const sessions = await data_source_1.AppDataSource.getRepository(Session_1.Session).find({
            where: { candidat: { userId } },
            relations: { config: true, configMain: true },
            order: { createdAt: "DESC" },
        });
        return res.json({
            userId: candidat.userId,
            user: {
                firstName: candidat.user.first_name,
                lastName: candidat.user.last_name,
                email: candidat.user.email,
                phone: candidat.user.phone || null,
            },
            educationLevel: candidat.educationLevel || null,
            interest: candidat.interest || null,
            CECRL_EN_LEVEL: candidat.CECRL_EN_LEVEL,
            CECRL_EN_SCORE: candidat.CECRL_EN_SCORE,
            CECRL_FR_LEVEL: candidat.CECRL_FR_LEVEL,
            CECRL_FR_SCORE: candidat.CECRL_FR_SCORE,
            AI_SCORE: candidat.AI_SCORE,
            JURY_SCORE: candidat.JURY_SCORE,
            FINAL_SCORE: candidat.FINAL_SCORE,
            CECRL_EN_COMPLETED: candidat.CECRL_EN_COMPLETED,
            CECRL_FR_COMPLETED: candidat.CECRL_FR_COMPLETED,
            MAIN_TEST_COMPLETED: candidat.MAIN_TEST_COMPLETED,
            CREATED_AT: candidat.CREATED_AT,
            UPDATED_AT: candidat.UPDATED_AT,
            sessions: sessions.map((session) => ({
                id: session.id,
                testCategory: session.testCategory,
                language: session.language,
                completed: session.completed,
                status: session.status,
                score: session.testCategory === "CECRL" ? session.CECRL_Score : null,
                level: session.testCategory === "CECRL" ? session.CECRL_LEVEL : null,
                createdAt: session.createdAt,
                updatedAt: session.updatedAt,
            })),
        });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "Failed to fetch candidate profile";
        return res.status(500).json({ error: message });
    }
};
UserController.createUser = async (req, res) => {
    try {
        const { role, ...userData } = req.body;
        const roleId = role?.id;
        const user = await userService_1.UserService.createUser(userData, roleId);
        // Load relation for response
        const userWithRole = await userRepo.findOne({
            where: { userId: user.userId },
            relations: ["role"],
        });
        res.json(userWithRole);
    }
    catch (err) {
        res.status(500).json({ message: err.message });
    }
};
UserController.getUserById = async (req, res) => {
    try {
        const user = await userRepo.findOneBy({ userId: Number(req.params.id) });
        if (!user)
            return res.status(404).json({ message: "Invalid credentials" });
        res.json(user);
    }
    catch (err) {
        res.status(500).json(err);
    }
};
UserController.updateUser = async (req, res) => {
    try {
        const userId = parseInt(req.params.id);
        const { role: roleData, ...otherData } = req.body; // separate role from other fields
        // Find user with current role loaded
        const user = await userRepo.findOne({
            where: { userId },
            relations: ['role'],
        });
        if (!user)
            return res.status(404).json({ message: 'Invalid credentials' });
        // If role is provided in request, update it
        if (roleData?.id) {
            const role = await data_source_1.AppDataSource.getRepository(Role_1.Role).findOneBy({ id: roleData.id });
            if (!role)
                return res.status(404).json({ message: 'Role not found' });
            user.role = role; // assign role entity
        }
        // Merge other fields (first_name, last_name, email, etc.)
        userRepo.merge(user, otherData);
        const result = await userRepo.save(user);
        // Optionally return with role relation populated
        const updatedUser = await userRepo.findOne({
            where: { userId: result.userId },
            relations: ['role'],
        });
        res.json(updatedUser);
    }
    catch (err) {
        res.status(500).json(err);
    }
};
UserController.getAllUsers = async (_req, res) => {
    try {
        const users = await userRepo.find();
        res.json(users);
    }
    catch (err) {
        res.status(500).json(err);
    }
};
UserController.getAllUsersByRole = async (req, res) => {
    try {
        const roleId = Number(req.params.id);
        const users = await userRepo.find({
            where: { role: { id: roleId } },
            relations: ["role"]
        });
        res.json(users);
    }
    catch (err) {
        res.status(500).json(err);
    }
};
