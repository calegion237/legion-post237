/** Usernames are Member IDs (or an admin-chosen name). Anything else is rejected before it reaches the database. */
export function normalizeUsername(raw: string): string | null {
  const u = raw.trim().toLowerCase();
  if (!/^[a-z0-9._-]{1,40}$/.test(u)) return null;
  // Member IDs are printed with leading zeros; people leave them off. Numeric IDs are compared without them.
  return /^[0-9]+$/.test(u) ? u.replace(/^0+(?=[0-9])/, "") : u;
}

export const SUPER_ADMIN_USERNAME = "portaladmin";
export const SUPER_ADMIN_EMAIL = "portaladmin@calegion237.org";

/**
 * The address Supabase Auth knows an account by. The Super Admin uses its real, forwarded address; everyone else uses
 * a hidden `<username>@portal.calegion237.org` address that never receives mail.
 */
export function loginAddress(username: string): string {
  return username === SUPER_ADMIN_USERNAME ? SUPER_ADMIN_EMAIL : `${username}@portal.calegion237.org`;
}

const passwordMin = 12;

/** Returns a message if the password is not acceptable, otherwise null. */
export function passwordProblem(password: string, username?: string): string | null {
  if (password.length < passwordMin) return `Use at least ${passwordMin} characters.`;
  if (password.length > 200) return "That password is too long.";
  if (username && password.toLowerCase().includes(username)) return "The password cannot contain your username.";
  if (new Set(password).size < 5) return "Use a more varied password.";
  return null;
}
