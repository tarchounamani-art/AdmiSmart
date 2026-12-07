import { Request, Response, NextFunction } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";



export type TokenPayload = JwtPayload & {
  userId: number;          // ou string selon ton code
  role: string;
};

declare module "express-serve-static-core" {
  interface Request {
    user?: TokenPayload;
  }
}


export const authenticateJWT = async  (
  req: Request,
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
    ) as TokenPayload;

    const rawUserId = (decoded as any).userId ?? (decoded as any).id ?? (decoded as any).sub;
    const userId = Number(rawUserId);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(401).json({ message: "Invalid authenticated user" });
    }

    req.user = { ...decoded, userId, role: String((decoded as any).role ?? "") };

    next();

  } catch (err) {
    return res.status(403).json({ message: "Invalid or expired token" });
  }
};

