"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OtpService = void 0;
const data_source_1 = require("../data-source");
const EmailOtp_1 = require("../entity/EmailOtp");
class OtpService {
    static generateOtp() {
        return Math.floor(100000 + Math.random() * 900000).toString();
    }
    static async saveOtp(email, otp) {
        const repo = data_source_1.AppDataSource.getRepository(EmailOtp_1.EmailOtp);
        const expires = new Date();
        expires.setMinutes(expires.getMinutes() + 5);
        const otpEntity = repo.create({
            email,
            otp,
            expiresAt: expires
        });
        await repo.save(otpEntity);
    }
    static async verifyOtp(email, otp) {
        const repo = data_source_1.AppDataSource.getRepository(EmailOtp_1.EmailOtp);
        const record = await repo.findOne({
            where: { email, otp, verified: false },
            order: { createdAt: "DESC" }
        });
        if (!record)
            throw new Error("Invalid OTP");
        if (record.expiresAt < new Date())
            throw new Error("OTP expired");
        record.verified = true;
        await repo.save(record);
        return true;
    }
}
exports.OtpService = OtpService;
