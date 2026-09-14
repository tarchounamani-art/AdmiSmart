"use strict";
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RoleController = void 0;
const data_source_1 = require("../data-source");
const Role_1 = require("../entity/Role");
const roleRepo = data_source_1.AppDataSource.getRepository(Role_1.Role);
class RoleController {
}
exports.RoleController = RoleController;
_a = RoleController;
RoleController.createRole = async (req, res) => {
    try {
        const role = roleRepo.create(req.body);
        const result = await roleRepo.save(role);
        res.json(result);
    }
    catch (err) {
        res.status(500).json(err);
    }
};
RoleController.getAllRoles = async (_req, res) => {
    try {
        const roles = await roleRepo.find({
            relations: ["users"]
        });
        res.json(roles);
    }
    catch (err) {
        res.status(500).json(err);
    }
};
RoleController.updateRole = async (req, res) => {
    try {
        const user = await roleRepo.findOneBy({ id: Number(req.params.id) });
        if (!user)
            return res.status(404).json({ message: "Role not found" });
        roleRepo.merge(user, req.body);
        const result = await roleRepo.save(user);
        res.json(result);
    }
    catch (err) {
        res.status(500).json(err);
    }
};
