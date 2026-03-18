import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { UserService } from "../services/userService";
import { User } from "../entity/User";
import { Role } from "../entity/Role";

const userRepo = AppDataSource.getRepository(User);
//const roleRepo = AppDataSource.getRepository(Role);

export class UserController {



     static createUser = async (req: Request, res: Response) => {
    try {
      const { role, ...userData } = req.body;
      const roleId = role?.id;
      const user = await UserService.createUser(userData, roleId);

      // Load relation for response
      const userWithRole = await userRepo.findOne({
        where: { userId: user.userId },
        relations: ["role"],
      });

      res.json(userWithRole);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  };

    static getUserById = async (req: Request, res: Response) => {
        try {
            const user = await userRepo.findOneBy({ userId: Number(req.params.id) });
            if (!user) return res.status(404).json({ message: "Invalid credentials" });
            res.json(user);
        } catch (err) {
            res.status(500).json(err);
        }
    };

   

static updateUser = async (req: Request, res: Response) => {
  try {
    
    const userId = parseInt(req.params.id  as string);
    const { role: roleData, ...otherData } = req.body; // separate role from other fields

    // Find user with current role loaded
    const user = await userRepo.findOne({
      where: { userId },
      relations: ['role'],
    });

    if (!user) return res.status(404).json({ message: 'Invalid credentials' });

    // If role is provided in request, update it
    if (roleData?.id) {
      const role = await AppDataSource.getRepository(Role).findOneBy({ id: roleData.id });
      if (!role) return res.status(404).json({ message: 'Role not found' });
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
  } catch (err) {
    res.status(500).json(err);
  }
};


    static getAllUsers = async (_req: Request, res: Response) => {
        try {
            const users = await userRepo.find();
            res.json(users);
        } catch (err) {
            res.status(500).json(err);
        }
    };


    static getAllUsersByRole = async (req: Request, res: Response) => {
    try {

      const roleId = Number(req.params.id);

      const users = await userRepo.find({
        where: { role: { id: roleId } },
        relations: ["role"]
      });

      res.json(users);

    } catch (err) {
      res.status(500).json(err);
    }
  };
}