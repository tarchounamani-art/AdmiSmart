import { Request, Response, NextFunction } from "express";


export const authorizeRoles = (allowedRoles: string[]) => {

  return (req: Request, res: Response, next: NextFunction) => {

    const userRole = req.user?.role;

    if (!userRole)
      return res.status(403).json({ message: "Role missing in token" });

    if (!allowedRoles.includes(userRole))
      return res.status(403).json({ message: "Access denied" });

    next();
  };
};
