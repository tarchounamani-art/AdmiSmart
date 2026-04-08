import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";


export interface AuthRequest extends Request {
  user?: any;
}

export const authenticateJWT = async  (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {

  //const authHeader = req.headers.authorization;
  const token = req.cookies.token;

  if (!token)
    return res.status(401).json({ message: "Token required" });

  try {
 // 1) Verify JWT
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "default_secret"
    );

    req.user = decoded;

    next();

  } catch (err) {
    return res.status(403).json({ message: "Invalid or expired token" });
  }
};

