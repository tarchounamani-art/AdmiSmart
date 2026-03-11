import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { Role } from "../entity/Role";

const roleRepo = AppDataSource.getRepository(Role);

export class RoleController {

  static createRole = async (req: Request, res: Response) => {
    try {

      const role = roleRepo.create(req.body);
      const result = await roleRepo.save(role);

      res.json(result);

    } catch (err) {
      res.status(500).json(err);
    }
  };

  static getAllRoles = async (_req: Request, res: Response) => {
    try {

      const roles = await roleRepo.find({
        relations: ["users"]
      });

      res.json(roles);

    } catch (err) {
      res.status(500).json(err);
    }
  };

  static updateRole = async (req: Request, res: Response) => {
          try {
              const user = await roleRepo.findOneBy({ id: Number(req.params.id) });
              if (!user) return res.status(404).json({ message: "Role not found" });
  
              roleRepo.merge(user, req.body);
              const result = await roleRepo.save(user);
              res.json(result);
          } catch (err) {
              res.status(500).json(err);
          }
      };
}