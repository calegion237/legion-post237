// One-time and repeatable portal setup (card #25). Usage: node --env-file=.env scripts/portal-setup.mjs <command> [args]
//   email-templates            set the password-reset email wording and link in Supabase
//   create-super-admin         create portaladmin@calegion237.org (no usable password) if it does not exist
//   send-reset [redirectBase]  email the Super Admin a set-password link (default base http://localhost:3000)
// The password is never seen or chosen by anyone but the owner: it is set through the emailed link.
import { createClient } from "@supabase/supabase-js";

const id = process.env.SUPABASE_PROJECT_ID;
const url = `https://${id}.supabase.co`;
const EMAIL = "portaladmin@calegion237.org";
const [cmd, arg] = process.argv.slice(2);

if (cmd === "email-templates") {
  const html = `<h2>Set your Post 237 portal password</h2>
<p>Someone asked to set or reset the password for the American Legion Post 237 member portal. If that was you, use the button below. The link works once and for a short time.</p>
<p><a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&amp;type=recovery" style="display:inline-block;background:#071F32;color:#FFF9ED;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:bold">Set my password</a></p>
<p>If you did not ask for this, you can ignore this email. Your password has not changed.</p>
<p>American Legion Post 237 &middot; Pleasanton, California</p>`;
  const r = await fetch(`https://api.supabase.com/v1/projects/${id}/config/auth`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${process.env.SUPABASE_ORGANIZATION_ACCESS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ mailer_subjects_recovery: "Set your Post 237 portal password", mailer_templates_recovery_content: html }),
  });
  console.log("email templates:", r.status, r.ok ? "updated" : await r.text());
} else if (cmd === "create-super-admin") {
  const admin = createClient(url, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
  const { data, error } = await admin.auth.admin.createUser({
    email: EMAIL,
    email_confirm: true,
    password: crypto.randomUUID() + crypto.randomUUID(), // unknowable; replaced through the emailed link
  });
  console.log(error ? `not created: ${error.message}` : `created ${data.user.id}`);
} else if (cmd === "send-reset") {
  const base = arg ?? "http://localhost:3000";
  const r = await fetch(`${url}/auth/v1/recover?redirect_to=${encodeURIComponent(`${base}/portal/auth/confirm`)}`, {
    method: "POST",
    headers: { apikey: process.env.SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ email: EMAIL }),
  });
  console.log("reset email:", r.status, r.ok ? `sent to ${EMAIL}, link opens ${base}` : await r.text());
} else {
  console.log("commands: email-templates | create-super-admin | send-reset [redirectBase]");
}
