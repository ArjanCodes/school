import { hashSecret, readableCode } from "@/lib/auth/crypto";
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
  const data = {
    codeHash: hashSecret(code),
    attempts: 0,
    expiresAt: new Date(Date.now() + CODE_TTL_MS),
  };
  await db.loginCode.upsert({
    where: { email },
    create: { email, ...data },
    update: data,
  });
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
  const { count: counted } = await db.loginCode.updateMany({
    where: {
      email,
      attempts: { lt: MAX_CODE_ATTEMPTS },
      expiresAt: { gt: new Date() },
    },
    data: { attempts: { increment: 1 } },
  });
  if (counted === 0) {
    return null;
  }

  // Delete by email and hash, so of two requests with the same code only one wins.
  const { count: redeemed } = await db.loginCode.deleteMany({
    where: { email, codeHash: hashSecret(normalizeCode(code)) },
  });
  if (redeemed === 0) {
    return null;
  }

  return db.user.upsert({ where: { email }, create: { email }, update: {} });
}
