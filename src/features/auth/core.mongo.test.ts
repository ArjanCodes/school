import { describe, expect, it } from "vitest";
import { db } from "../../../tests/helpers/unit";
import {
  issueLoginCode,
  MAX_CODE_ATTEMPTS,
  normalizeCode,
  redeemLoginCode,
} from "./core";

const email = "learner@example.test";

describe("login codes", () => {
  it("logs in with the code and creates the member on first login", async () => {
    const code = await issueLoginCode(email);

    const user = await redeemLoginCode(email, code);

    expect(user?.email).toBe(email);
    expect(await db.users.countDocuments()).toBe(1);
  });

  it("accepts the code typed in lowercase with spaces", async () => {
    const code = await issueLoginCode(email);
    const typed = `${code.slice(0, 4)} ${code.slice(4)}`.toLowerCase();

    expect(await redeemLoginCode(email, typed)).not.toBeNull();
  });

  it("works only once", async () => {
    const code = await issueLoginCode(email);
    await redeemLoginCode(email, code);

    expect(await redeemLoginCode(email, code)).toBeNull();
  });

  it("lets only one of two parallel requests with the same code in", async () => {
    const code = await issueLoginCode(email);

    const results = await Promise.all([
      redeemLoginCode(email, code),
      redeemLoginCode(email, code),
    ]);

    expect(results.filter(Boolean)).toHaveLength(1);
  });

  it("stops working after too many wrong guesses", async () => {
    const code = await issueLoginCode(email);
    for (let i = 0; i < MAX_CODE_ATTEMPTS; i++) {
      await redeemLoginCode(email, "WRONG");
    }

    expect(await redeemLoginCode(email, code)).toBeNull();
  });

  it("stops working when it expires", async () => {
    const code = await issueLoginCode(email);
    await db.loginCodes.updateOne(
      { email },
      { $set: { expiresAt: new Date(Date.now() - 1000) } },
    );

    expect(await redeemLoginCode(email, code)).toBeNull();
  });

  it("replaces the earlier code when a new one is asked for", async () => {
    const first = await issueLoginCode(email);
    const second = await issueLoginCode(email);

    expect(await redeemLoginCode(email, first)).toBeNull();
    expect(await redeemLoginCode(email, second)).not.toBeNull();
  });

  it("does not create a member for a wrong code", async () => {
    await issueLoginCode(email);
    await redeemLoginCode(email, "WRONG");

    expect(await db.users.countDocuments()).toBe(0);
  });

  it("normalizes typed codes", () => {
    expect(normalizeCode(" ab-cd 23 ")).toBe("ABCD23");
  });
});
