import { describe, expect, it } from "vitest";
import { hashPassword, passwordProblem, verifyPassword } from "./password";

describe("password hashing", () => {
  it("never stores the password and verifies it", async () => {
    const hash = await hashPassword("trek2027goa");
    expect(hash).not.toContain("trek2027goa");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(await verifyPassword("trek2027goa", hash)).toBe(true);
    expect(await verifyPassword("trek2027GOA", hash)).toBe(false);
  });
  it("salts each hash, so the same password hashes differently", async () => {
    expect(await hashPassword("same-pass-1")).not.toBe(await hashPassword("same-pass-1"));
  });
  it("rejects malformed stored hashes", async () => {
    expect(await verifyPassword("x", "plain-text")).toBe(false);
  });
  it("asks for 8+ characters with a letter and a number", () => {
    expect(passwordProblem("short1")).toMatch(/8/);
    expect(passwordProblem("onlyletters")).toMatch(/letter and one number/);
    expect(passwordProblem("12345678")).toMatch(/letter and one number/);
    expect(passwordProblem("goodpass9")).toBeNull();
  });
});
