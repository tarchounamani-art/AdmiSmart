"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedInitialData = seedInitialData;
const data_source_1 = require("../data-source");
const Role_1 = require("../entity/Role");
const User_1 = require("../entity/User");
const INITIAL_ROLES = ["ADMIN", "CANDIDAT", "JURY"];
async function seedInitialData() {
    const roleRepository = data_source_1.AppDataSource.getRepository(Role_1.Role);
    const userRepository = data_source_1.AppDataSource.getRepository(User_1.User);
    for (const name of INITIAL_ROLES) {
        const existingRole = await roleRepository.findOneBy({ name });
        if (!existingRole) {
            await roleRepository.save(roleRepository.create({ name }));
        }
    }
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (!adminEmail || !adminPassword) {
        throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD must be set to seed the admin user");
    }
    const existingAdmin = await userRepository.findOneBy({ email: adminEmail });
    if (existingAdmin) {
        console.log(`Initial admin already exists: ${adminEmail}`);
        return;
    }
    const adminRole = await roleRepository.findOneByOrFail({ name: "ADMIN" });
    const admin = userRepository.create({
        first_name: process.env.ADMIN_FIRST_NAME || "Admin",
        last_name: process.env.ADMIN_LAST_NAME || "User",
        email: adminEmail,
        password: adminPassword,
        phone: "",
        role: adminRole,
    });
    await userRepository.save(admin);
    console.log(`Created initial admin user: ${adminEmail}`);
}
