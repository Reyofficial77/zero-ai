import { Resend } from "resend";

export async function sendPasswordResetEmail(to: string, link: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY is not set");
  const resend = new Resend(key);
  const { error } = await resend.emails.send({
    from: "Zero AI <onboarding@resend.dev>",
    to,
    subject: "Reset your Zero AI password",
    html: `<p>Use the link below to set a new password. It expires in 30 minutes and works once.</p><p><a href="${link}">${link}</a></p><p>If you did not request this, you can ignore this email.</p>`,
  });
  if (error) throw new Error(error.message);
}
