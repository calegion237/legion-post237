import { describe, expect, it } from "vitest";
import { generateRecoveryCodes, hashRecoveryCode, normalizeRecoveryCode } from "./recovery-codes";
import { loginAddress, normalizeUsername, passwordProblem } from "./usernames";

describe("usernames", () => {
  it("accepts Member IDs and rejects anything odd", () => {
    expect(normalizeUsername(" 1234567 ")).toBe("1234567");
    expect(normalizeUsername("PortalAdmin")).toBe("portaladmin");
    expect(normalizeUsername("000205494310")).toBe("205494310");
    expect(normalizeUsername("205494310")).toBe("205494310");
    expect(normalizeUsername("000")).toBe("0");
    expect(normalizeUsername("a@b.com")).toBeNull();
    expect(normalizeUsername("")).toBeNull();
    expect(normalizeUsername("x".repeat(41))).toBeNull();
  });
  it("maps usernames to login addresses", () => {
    expect(loginAddress("portaladmin")).toBe("portaladmin@calegion237.org");
    expect(loginAddress("1234567")).toBe("1234567@portal.calegion237.org");
  });
  it("enforces the password rules", () => {
    expect(passwordProblem("short")).toMatch(/12/);
    expect(passwordProblem("aaaaaaaaaaaaaaaa")).not.toBeNull();
    expect(passwordProblem("portaladmin-is-me-123", "portaladmin")).not.toBeNull();
    expect(passwordProblem("correct horse battery staple")).toBeNull();
  });
});

describe("recovery codes", () => {
  it("makes distinct, well-formed codes that normalize back to hashes", () => {
    const codes = generateRecoveryCodes();
    expect(new Set(codes).size).toBe(10);
    for (const c of codes) {
      expect(c).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
      const n = normalizeRecoveryCode(c.toLowerCase().replace(/-/g, " "));
      expect(n).not.toBeNull();
      expect(hashRecoveryCode(n!)).toBe(hashRecoveryCode(normalizeRecoveryCode(c)!));
    }
  });
  it("rejects things that are not codes", () => {
    expect(normalizeRecoveryCode("12345")).toBeNull();
    expect(normalizeRecoveryCode("")).toBeNull();
  });
});
