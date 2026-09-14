"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const passport_1 = __importDefault(require("passport"));
const passport_google_oauth20_1 = require("passport-google-oauth20");
const data_source_1 = require("../data-source");
const User_1 = require("../entity/User");
const Role_1 = require("./Role");
passport_1.default.use(new passport_google_oauth20_1.Strategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    //  Correct callback URL to match the route
    callbackURL: "http://localhost:3000/AdmiSmart/auth/sso/google/callback",
}, async (_accessToken, _refreshToken, profile, done) => {
    try {
        const userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
        const roleRepo = data_source_1.AppDataSource.getRepository(Role_1.Role);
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
    }
    catch (err) {
        return done(err);
    }
}));
exports.default = passport_1.default;
