import { createHash, randomBytes } from "node:crypto";

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I

/** Ten one-time codes shown to the user once, like ABCD-EFGH-JKLM. Only their hashes are stored. */
export function generateRecoveryCodes(count = 10): string[] {
  return Array.from({ length: count }, () => {
    const bytes = randomBytes(12);
    const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]);
    return [chars.slice(0, 4), chars.slice(4, 8), chars.slice(8, 12)].map((g) => g.join("")).join("-");
  });
}

/** Typing is forgiving: case, spaces and dashes do not matter. Returns null if it cannot be a code. */
export function normalizeRecoveryCode(raw: string): string | null {
  const c = raw.toUpperCase().replace(/[\s-]/g, "");
  return /^[A-Z2-9]{12}$/.test(c) ? c : null;
}

export function hashRecoveryCode(normalized: string): string {
  return createHash("sha256").update(normalized).digest("hex");
}
