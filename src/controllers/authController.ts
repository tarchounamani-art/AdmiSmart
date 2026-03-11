import { Request, Response } from "express";
import { UserService } from "../services/userService";
import * as jwt from "jsonwebtoken";
import * as bcrypt from "bcrypt";



export class AuthController {



  static register = async (req: Request, res: Response) => {
    try {
      const userData = req.body;

      // Use the service's register method (handles default role + password hash)
      const user = await UserService.registerUser(userData);

      res.status(201).json(user);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  };

   static login = async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
      }

      // Use UserService to find the user by email
      const user = await UserService.getUserByEmail(email); 
      if (!user) return res.status(404).json({ message: "User not found" });

      // Compare hashed password
      const isMatch = await bcrypt.compare(password, user.password);
       console.log("Plain password:", password);
       console.log("Plain password hashed :",  await bcrypt.hash(password!, 10));
       
      console.log("Hashed password:", user.password);
      console.log("Password match:", isMatch);
      if (!isMatch) return res.status(401).json({ message: "Invalid password" });

     

      // Generate JWT token
      const token = jwt.sign(
        { userId: user.userId, role: user.role?.name },
        process.env.JWT_SECRET || "default_secret",
        { expiresIn: "1h" }
      );
      
       //  Store token in cookie
    res.cookie("token", token, {
      httpOnly: true,              // JS cannot access it
      secure: process.env.NODE_ENV === "production", 
      sameSite: "strict",
      maxAge: 60 * 60 * 1000      // 1 hour
    });

      res.json({ message: "Login successful",user, token });
          
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  };
static logout = async (_req: Request, res: Response) => {

  res.clearCookie("token");

  res.json({ message: "Logged out successfully" });

};

}