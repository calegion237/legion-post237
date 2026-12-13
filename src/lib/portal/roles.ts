/** Roles an admin may hand out (the database allows only these), with the names shown on screen. */
export const assignableRoles = [
  { key: "portal_admin", label: "Portal Admin" },
  { key: "manage_membership", label: "Manage Membership" },
] as const;

export const roleLabels: Record<string, string> = Object.fromEntries(assignableRoles.map((r) => [r.key, r.label]));
