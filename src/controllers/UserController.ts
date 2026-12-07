import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { UserService } from "../services/userService";
import { User } from "../entity/User";
import { Role } from "../entity/Role";
import { Candidat } from "../entity/Candidat";
import { Session } from "../entity/Session";

const userRepo = AppDataSource.getRepository(User);
//const roleRepo = AppDataSource.getRepository(Role);

export class UserController {



    static getCandidateProfile = async (req: Request, res: Response) => {
      const rawUserId = req.user?.userId ?? (req.user as any)?.id;
      const userId = Number(rawUserId);
      if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(401).json({ error: "Invalid authenticated user" });
      }
      if (!userId) return res.status(401).json({ error: "Unauthorized" });

      try {
        const candidat = await AppDataSource.getRepository(Candidat).findOne({
          where: { user: { userId } },
          relations: { user: true },
        });
        if (!candidat) return res.status(404).json({ error: "Candidate profile not found" });

        const sessions = await AppDataSource.getRepository(Session).find({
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
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Failed to fetch candidate profile";
        return res.status(500).json({ error: message });
      }
    };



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