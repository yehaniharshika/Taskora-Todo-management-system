// Sends the password reset email. Development placeholder: prints the reset link in the server terminal instead of sending real mail.
export async function sendPasswordResetEmail(to: string, token: string) {
  const baseUrl = process.env.APP_URL ?? "http://localhost:3000";
  console.log(`\n[mail] Password reset requested for ${to}`);
  console.log(`[mail] Reset link (valid for 1 hour): ${baseUrl}/reset-password?token=${token}\n`);
}