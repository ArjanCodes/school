import type { Session, User } from "@prisma/client";
import { cookies } from "next/headers";
import { cache } from "react";
import { environment } from "@/config";
import db from "@/lib/db";
import { hashSecret, randomToken } from "./crypto";

const COOKIE_NAME = "school_session";
const DAY_MS = 24 * 60 * 60 * 1000;
const SESSION_DAYS = 30;

export type AuthedSession = { user: User; session: Session };

export async function createSession(userId: string): Promise<string> {
  const token = randomToken();
  await db.session.create({
    data: {
      id: hashSecret(token),
      userId,
      expiresAt: new Date(Date.now() + SESSION_DAYS * DAY_MS),
    },
  });
  await db.user.update({
    where: { id: userId },
    data: { lastActive: new Date() },
  });
  return token;
}

/** Returns the session for a cookie token, sliding its expiry when it is past half its life. */
export async function validateSessionToken(
  token: string,
): Promise<AuthedSession | null> {
  const id = hashSecret(token);
  const result = await db.session.findUnique({
    where: { id },
    include: { user: true },
  });
  if (!result) {
    return null;
  }

  const { user, ...session } = result;
  const now = Date.now();
  if (now >= session.expiresAt.getTime()) {
    await db.session.deleteMany({ where: { id } });
    return null;
  }

  if (now >= session.expiresAt.getTime() - (SESSION_DAYS / 2) * DAY_MS) {
    session.expiresAt = new Date(now + SESSION_DAYS * DAY_MS);
    await db.session.update({
      where: { id },
      data: { expiresAt: session.expiresAt },
    });
  }

  return { user, session };
}

export async function invalidateSessionToken(token: string): Promise<void> {
  await db.session.deleteMany({ where: { id: hashSecret(token) } });
}

export async function setSessionCookie(token: string): Promise<void> {
  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: environment !== "development",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function readSessionCookie(): Promise<string | null> {
  return (await cookies()).get(COOKIE_NAME)?.value ?? null;
}

export async function clearSessionCookie(): Promise<void> {
  (await cookies()).delete(COOKIE_NAME);
}

export const getCurrentSession = cache(
  async (): Promise<AuthedSession | null> => {
    const token = await readSessionCookie();
    return token ? validateSessionToken(token) : null;
  },
);
