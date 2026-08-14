import nodemailer from 'nodemailer';

export class EmailService {
  static async sendVerificationEmail(toEmail, verificationCode) {
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT,
        secure: process.env.SMTP_PORT === '465',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      const mailOptions = {
        from: `"Chatty App" <${process.env.SMTP_USER}>`,
        to: toEmail,
        subject: 'Verify your Chatty Account',
        text: `Your verification code is: ${verificationCode}\n\nThis code will expire in 10 minutes.`,
        html: `<p>Your verification code is: <strong>${verificationCode}</strong></p><p>This code will expire in 10 minutes.</p>`,
      };

      await transporter.sendMail(mailOptions);
      console.log(`[EmailService] Verification email sent to ${toEmail}`);
    } catch (error) {
      console.error(`[EmailService] Error sending verification email:`, error);
      // Depending on requirements, we might throw error or handle it gracefully
      // throw error; 
    }
  }
}
