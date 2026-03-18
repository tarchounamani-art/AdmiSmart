import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { AppDataSource } from "../data-source";
import { User } from "../entity/User";
import { Role } from "./Role";

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      //  Correct callback URL to match the route
      callbackURL: "http://localhost:3000/AdmiSmart/auth/sso/google/callback",
    },
    async (_accessToken, _refreshToken, profile, done) => {
      try {
        const userRepo = AppDataSource.getRepository(User);
        const roleRepo = AppDataSource.getRepository(Role);
        
        let user = await userRepo.findOne({ where: { googleId: profile.id } });

        if (!user) {
                // ✅ Find CANDIDAT role from database
          const defaultRole = await roleRepo.findOne({ where: { name: "CANDIDAT" } });
          
          if (!defaultRole) {
            return done(new Error("Default role CANDIDAT not found in database"));
          }

          user = userRepo.create({
            googleId: profile.id,
            email: profile.emails?.[0].value,
            first_name: profile.name?.givenName ?? "",
            last_name: profile.name?.familyName ?? "",
            //  Set empty password for Google users
            password: "",
            phone: "",
            role: defaultRole, // ✅ Assign CANDIDAT role
          });
          await userRepo.save(user);
        }
        return done(null, user);
      } catch (err) {
        return done(err);
      }
    }
  )
);

export default passport;