// Sends the password reset email over SMTP (a Gmail App Password works).
import nodemailer, { type Transporter } from "nodemailer";

let transporter: Transporter | null = null;

function getTransporter() {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;

  const port = Number(process.env.SMTP_PORT ?? 465);
  transporter ??= nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465, // 465 = SSL from the start, 587 = STARTTLS
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  return transporter;
}

function resetEmailHtml(link: string) {
  // Email clients ignore most CSS, so everything is inline.
  return `
<div style="background:#f1f5f9;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;">
  <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px;">
    <h1 style="margin:0 0 8px;font-size:22px;color:#1e2255;">Reset your password</h1>
    <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#475569;">
      We received a request to reset the password for your Taskora account.
      Click the button below to choose a new one. This link works for 1 hour.
    </p>
    <a href="${link}"
       style="display:inline-block;background:#5b6cff;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:12px 28px;border-radius:12px;">
      Reset password
    </a>
    <p style="margin:24px 0 4px;font-size:13px;color:#64748b;">Button not working? Copy this link into your browser:</p>
    <p style="margin:0;font-size:13px;word-break:break-all;"><a href="${link}" style="color:#5b6cff;">${link}</a></p>
    <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0;" />
    <p style="margin:0;font-size:12px;color:#94a3b8;">
      If you did not ask for this, you can ignore this email. Your password will not change.
    </p>
  </div>
</div>`;
}

export async function sendPasswordResetEmail(to: string, token: string) {
  const baseUrl = process.env.APP_URL ?? "http://localhost:3000";
  const link = `${baseUrl}/reset-password?token=${token}`;

  const mail = getTransporter();
  if (!mail) {
    console.log(
      `\n[mail] SMTP is not configured, so no email was sent. Password reset for ${to}`,
    );
    console.log(`[mail] Reset link (valid for 1 hour): ${link}\n`);
    return;
  }

  const info = await mail.sendMail({
    from: process.env.MAIL_FROM ?? process.env.SMTP_USER,
    to,
    subject: "Reset your Taskora password",
    text: `Reset your Taskora password using this link (valid for 1 hour):\n\n${link}\n\nIf you did not ask for this, you can ignore this email.`,
    html: resetEmailHtml(link),
  });

  console.log(
    `[mail] Reset email to ${to}: accepted=${JSON.stringify(info.accepted)} rejected=${JSON.stringify(info.rejected)} response="${info.response}"`,
  );
}
