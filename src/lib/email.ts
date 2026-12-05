import { Resend } from "resend";

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export async function sendPasswordResetEmail(to: string, link: string) {
  if (!/^https?:\/\//i.test(link)) {
    throw new Error("Invalid reset URL protocol");
  }
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY is not set");
  const safeLink = escapeHtml(link);
  const resend = new Resend(key);
  const { error } = await resend.emails.send({
    from: "Zero AI <onboarding@resend.dev>",
    to,
    subject: "Reset your Zero AI password",
    html: `<p>Use the link below to set a new password. It expires in 30 minutes and works once.</p><p><a href="${safeLink}">${safeLink}</a></p><p>If you did not request this, you can ignore this email.</p>`,
  });
  if (error) throw new Error(error.message);
}
