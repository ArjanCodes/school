import { redirect } from "next/navigation";
import { cache } from "react";
import { type AuthedSession, getCurrentSession } from "./session";

export const requireUser = cache(async (): Promise<AuthedSession> => {
  const authed = await getCurrentSession();
  if (!authed) {
    redirect("/auth/login");
  }
  return authed;
});

export async function redirectIfAuthenticated(): Promise<void> {
  if (await getCurrentSession()) {
    redirect("/dashboard");
  }
}
