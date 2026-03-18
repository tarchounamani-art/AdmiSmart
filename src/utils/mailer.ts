import nodemailer from "nodemailer";


console.log("My smtp email ", process.env.SMTP_USER, process.env.SMTP_PASS);

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.SMTP_USER, // your Gmail address
    pass: process.env.SMTP_PASS  // your Gmail app password
  }
});

export async function sendOtpEmail(email: string, otp: string) {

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