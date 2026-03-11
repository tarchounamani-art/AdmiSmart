import { User } from "../entity/User";
import { Role } from "../entity/Role";
import { AppDataSource } from "../data-source";

const userRepo = AppDataSource.getRepository(User);
const roleRepo = AppDataSource.getRepository(Role);

export class UserService {
  // Create user with existing Role entity
  static async createUser(userData: Partial<User>, roleId?: number) {
  let role: Role | undefined;

  if (roleId) {
    role = (await roleRepo.findOneBy({ id: roleId })) ?? undefined;
    if (!role) throw new Error("Role not found");
  }

  const user = userRepo.create(userData);
  if (role) user.role = role;

  return await userRepo.save(user);
}

  // Create user with default role name (used for registration)
  static async registerUser(userData: Partial<User>, defaultRoleName = "candidat") {


    // Find default role
    const role = await roleRepo.findOneBy({ name: defaultRoleName });
    if (!role) throw new Error(`Default role '${defaultRoleName}' not found`);

    const user = userRepo.create({ ...userData, role });
    return await userRepo.save(user);
  }

  // Find user by email with role relation
static async getUserByEmail(email: string) {
  const userRepo = AppDataSource.getRepository(User);
  return userRepo.findOne({
    where: { email },
    relations: ["role"], // load the role
  });
}
}