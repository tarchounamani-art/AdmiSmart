import { AppDataSource } from "../data-source";
import { EmailOtp } from "../entity/EmailOtp";

export class OtpService {

  static generateOtp() {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  static async saveOtp(email: string, otp: string) {

    const repo = AppDataSource.getRepository(EmailOtp);

    const expires = new Date();
    expires.setMinutes(expires.getMinutes() + 5);

    const otpEntity = repo.create({
      email,
      otp,
      expiresAt: expires
    });

    await repo.save(otpEntity);

  }

  static async verifyOtp(email: string, otp: string) {

    const repo = AppDataSource.getRepository(EmailOtp);

    const record = await repo.findOne({
      where: { email, otp, verified: false },
      order: { createdAt: "DESC" }
    });

    if (!record) throw new Error("Invalid OTP");

    if (record.expiresAt < new Date())
      throw new Error("OTP expired");

    record.verified = true;

    await repo.save(record);

    return true;

  }

}