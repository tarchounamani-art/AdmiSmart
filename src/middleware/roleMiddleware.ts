import { Response, NextFunction } from "express";
import { AuthRequest } from "./authMiddleware";

export const authorizeRoles = (...allowedRoles: string[]) => {

  return (req: AuthRequest, res: Response, next: NextFunction) => {

    const userRole = req.user?.role;

    if (!userRole)
      return res.status(403).json({ message: "Role missing in token" });

    if (!allowedRoles.includes(userRole))
      return res.status(403).json({ message: "Access denied" });

    next();
  };
};
