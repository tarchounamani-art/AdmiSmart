"use strict";
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserController = void 0;
const data_source_1 = require("../data-source");
const userService_1 = require("../services/userService");
const User_1 = require("../entity/User");
const Role_1 = require("../entity/Role");
const userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
//const roleRepo = AppDataSource.getRepository(Role);
class UserController {
}
exports.UserController = UserController;
_a = UserController;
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
