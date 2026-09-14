"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendOtpEmail = sendOtpEmail;
const nodemailer_1 = __importDefault(require("nodemailer"));
console.log("My smtp email ", process.env.SMTP_USER, process.env.SMTP_PASS);
const transporter = nodemailer_1.default.createTransport({
    service: "gmail",
    auth: {
        user: process.env.SMTP_USER, // your Gmail address
        pass: process.env.SMTP_PASS // your Gmail app password
    }
});
async function sendOtpEmail(email, otp) {
    await transporter.sendMail({
        from: '"AdmiSmart" <noreply@admismart.com>',
        to: email,
        subject: "Your OTP Code",
        html: `
      <h2>Your OTP Code</h2>
      <p>${otp}</p>
      <p>This code expires in 5 minutes.</p>
    `
    });
}
