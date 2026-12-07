import { hashSecret, readableCode } from "@/lib/auth/crypto";
import { findOrCreateUser } from "@/lib/auth/users";
import db from "@/lib/db";

const CODE_TTL_MS = 15 * 60 * 1000;
export const MAX_CODE_ATTEMPTS = 5;

/** Codes are typed by hand, so accept lowercase and stray spaces or dashes. */
export function normalizeCode(code: string): string {
  return code.replace(/[\s-]/g, "").toUpperCase();
}

/** Creates a fresh login code for the email, replacing any earlier one. */
export async function issueLoginCode(email: string): Promise<string> {
  const code = readableCode();
  await db.loginCodes.updateOne(
    { email },
    {
      $set: {
        codeHash: hashSecret(code),
        attempts: 0,
        expiresAt: new Date(Date.now() + CODE_TTL_MS),
      },
    },
    { upsert: true },
  );
  return code;
}

/**
 * Checks a login code. On success the code is used up and the member is
 * returned, created on their first login. Every guess counts against the
 * code, and after MAX_CODE_ATTEMPTS it stops working.
 */
export async function redeemLoginCode(email: string, code: string) {
  // Count the guess first, in one conditional write, so parallel guesses
  // cannot get past the limit.
  const counted = await db.loginCodes.updateOne(
    {
      email,
      attempts: { $lt: MAX_CODE_ATTEMPTS },
      expiresAt: { $gt: new Date() },
    },
    { $inc: { attempts: 1 } },
  );
  if (counted.modifiedCount === 0) {
    return null;
  }

  // Delete by email and hash, so of two requests with the same code only one wins.
  const redeemed = await db.loginCodes.deleteOne({
    email,
    codeHash: hashSecret(normalizeCode(code)),
  });
  if (redeemed.deletedCount === 0) {
    return null;
  }

  return findOrCreateUser(email);
}
