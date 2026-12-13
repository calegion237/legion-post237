import "server-only";

const FROM = "Post 237 Portal <noreply@send.calegion237.org>";

/** Sends one email through Resend with the send-only key. Returns false (and logs no personal data) on failure. */
export async function sendMail(to: string, subject: string, text: string, html: string): Promise<boolean> {
  const key = process.env.RESEND_SENDONLY_API_KEY;
  if (!key) {
    console.error("RESEND_SENDONLY_API_KEY is not set");
    return false;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [to], subject, text, html }),
  });
  if (!res.ok) console.error("email send failed", res.status);
  return res.ok;
}

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function passwordLinkEmail(link: string) {
  const subject = "Set your Post 237 portal password";
  const text = `Someone asked to set or reset the password for the American Legion Post 237 member portal.\n\nIf that was you, open this link. It works once and for a short time:\n${link}\n\nIf you did not ask for this, you can ignore this email. Nothing has changed.\n\nAmerican Legion Post 237, Pleasanton, California`;
  const html = `<p>Someone asked to set or reset the password for the American Legion Post 237 member portal.</p>
<p>If that was you, use the button below. The link works once and for a short time.</p>
<p><a href="${escapeHtml(link)}" style="display:inline-block;background:#071F32;color:#FFF9ED;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:bold">Set my password</a></p>
<p>If you did not ask for this, you can ignore this email. Nothing has changed.</p>
<p>American Legion Post 237 &middot; Pleasanton, California</p>`;
  return { subject, text, html };
}
