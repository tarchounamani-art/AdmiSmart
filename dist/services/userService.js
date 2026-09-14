"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserService = void 0;
const User_1 = require("../entity/User");
const Role_1 = require("../entity/Role");
const data_source_1 = require("../data-source");
const Candidat_1 = require("../entity/Candidat");
const userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
const roleRepo = data_source_1.AppDataSource.getRepository(Role_1.Role);
class UserService {
    // Create user with existing Role entity
    static async createUser(userData, roleId) {
        let role;
        //let existingUser: User | null ;
        console.log("userData sent to service:", userData);
        if (!userData.email) {
            console.log("Email is missing in userData:", userData);
            throw new Error("Email is required");
        }
        const existingUser = await UserService.getUserByEmail(userData.email);
        if (existingUser) {
            console.log("Existing user found with email:", existingUser.email);
            throw new Error("Email already in use");
        }
        if (roleId) {
            role = (await roleRepo.findOneBy({ id: roleId })) ?? undefined;
            if (!role)
                throw new Error("Role not found");
        }
        const user = userRepo.create(userData);
        if (role)
            user.role = role;
        await userRepo.save(user);
        // ✅ Create candidat automatically if role is CANDIDAT
        if (user.role.name === "CANDIDAT") {
            const candidat = new Candidat_1.Candidat();
            candidat.user = user;
            const candidatRepo = data_source_1.AppDataSource.getRepository(Candidat_1.Candidat);
            await candidatRepo.save(candidat);
        }
        return user;
    }
    // Create user with default role name (used for registration)
    static async registerUser(userData, defaultRoleName = "CANDIDAT") {
        // Find default role
        const role = await roleRepo.findOneBy({ name: defaultRoleName });
        if (!role)
            throw new Error(`Default role '${defaultRoleName}' not found`);
        //const user = userRepo.create({ ...userData, role });
        // return await userRepo.save(user);
        return await this.createUser(userData, role.id);
    }
    // Find user by email with role relation
    static async getUserByEmail(email, includePassword = false) {
        const repo = data_source_1.AppDataSource.getRepository(User_1.User);
        if (!includePassword) {
            return repo.findOne({ where: { email }, relations: ["role"] });
        }
        return repo
            .createQueryBuilder("user")
            .addSelect("user.password")
            .leftJoinAndSelect("user.role", "role")
            .where("user.email = :email", { email })
            .getOne();
    }
    static async getUserByID(userId) {
        const userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
        return userRepo.findOne({
            where: { userId },
            relations: ["role"], // load the role
        });
    }
}
exports.UserService = UserService;
