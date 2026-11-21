import { Request, Response } from "express";
import { UserService } from "../services/userService";
import * as jwt from "jsonwebtoken";
import * as bcrypt from "bcrypt";
import { sendOtpEmail } from "../utils/mailer";
import { OtpService } from "../services/otpService";
import { User } from "../entity/User";



export class AuthController {

  static generateJwt(user: User) {
    return jwt.sign(
      { userId: user.userId, role: user.role?.name },
      process.env.JWT_SECRET || "default_secret",
      { expiresIn: "1h" }
    );
  }

  static register = async (req: Request, res: Response) => {
    try {
      const {
        first_name,
        last_name,
        email,
        password,
        phone,
        roleName
      } = req.body;

      // Accept both camelCase and snake_case from the client
      const userData = {
        first_name: first_name,
        last_name: last_name,
        email,
        password,
        phone
      };
      console.log("Request body:", req.body);
      console.log("Registration error for userData.first_name:", req.body.first_name + "   firstName   " + req.body.firstName);
      // Basic server-side validation
      if (!userData.first_name || !userData.last_name || !userData.email || !userData.password) {
        return res.status(400).json({ message: "first_name, last_name, email and password are required" });
      }

      // Use the service's register method (handles default role + password hash)
      const user = await UserService.registerUser(userData, roleName);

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
      const user = await UserService.getUserByEmail(email, true); // include password
      if (!user) return res.status(404).json({ message: "User not found" });

      // Compare hashed password
      const isMatch = await bcrypt.compare(password, user.password);
      console.log("Plain password:", password);
      console.log("Plain password hashed :", await bcrypt.hash(password!, 10));

      console.log("Hashed password:", user.password);
      console.log("Password match:", isMatch);
      if (!isMatch) return res.status(401).json({ message: "Invalid password" });



      // Generate JWT token
      const token = AuthController.generateJwt(user);


      //  Store token in cookie
      res.cookie("token", token, {
        httpOnly: true,
        secure: false,       // localhost
        sameSite: "lax",     // allow cross-origin requests from frontend
        maxAge: 60 * 60 * 1000
      });

      res.json({ message: "Login successful", user });

    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  };
  static logout = async (_req: Request, res: Response) => {

    res.clearCookie("token", { path: "/" });

    res.json({ message: "Logged out successfully" });

  };

  static async me(req: any, res: any) {
    try {
      res.json({ user: req.user });
    } catch (error) {
      res.status(401).json({ message: "Not authenticated" });
    }
  }
  static async requestOtp(req: Request, res: Response) {

    try {

      const { email } = req.body;

      if (!email)
        return res.status(400).json({ message: "Email is required" });

      const user = await UserService.getUserByEmail(email);

      if (!user)
        return res.status(404).json({ message: "User not found" });

      const otp = OtpService.generateOtp();

      await OtpService.saveOtp(email, otp);

      await sendOtpEmail(email, otp);

      res.json({ message: "OTP sent" });

    } catch (err: any) {

      res.status(500).json({ message: err.message });

    }

  }

  static async verifyOtp(req: Request, res: Response) {

    try {

      const { email, otp } = req.body;

      await OtpService.verifyOtp(email, otp);

      const user = await UserService.getUserByEmail(email);

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const token = AuthController.generateJwt(user);

      res.json({ user, token });

    } catch (err: any) {

      res.status(400).json({ message: err.message });

    }
  }

  static async googleCallback(req: Request, res: Response) {
    try {
      const user = req.user as any; // passport attaches user
      if (!user) {
        return res.redirect("http://localhost:5173/AdmiSmart/login?error=auth_failed");
      }

      // Generate JWT
      const token = AuthController.generateJwt(user);

      // Set cookie
      res.cookie("token", token, { httpOnly: true, secure: false });
      // (set secure: true in production with HTTPS)

      // Redirect to frontend dashboard
      // res.redirect("http://localhost:5173/AdmiSmart/register"); //temporary path for testing

      // ✅ Fix 2: Pass token in URL so frontend can store it
      res.redirect(`http://localhost:5173/AdmiSmart/login?token=${token}`);

    } catch (error) {
      console.error(error);
      //res.redirect("/login");
      res.redirect("http://localhost:5173/AdmiSmart/login?error=server_error");

    }
  }
}

