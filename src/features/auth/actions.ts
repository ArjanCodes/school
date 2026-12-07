"use server";

import { redirect } from "next/navigation";
import { render } from "react-email";
import { config } from "@/config";
import LoginCodeMail from "@/emails/login-code";
import {
  clearSessionCookie,
  createSession,
  invalidateSessionToken,
  readSessionCookie,
  setSessionCookie,
} from "@/lib/auth/session";
import { sendMail } from "@/lib/integrations/scaleway";
import {
  ActionError,
  authActionClient,
  publicActionClient,
} from "@/lib/safe-action";
import { issueLoginCode, redeemLoginCode } from "./core";
import { requestCodeSchema, verifyCodeSchema } from "./schema";

export const requestLoginCodeAction = publicActionClient
  .inputSchema(requestCodeSchema)
  .action(async ({ parsedInput: { email } }) => {
    const code = await issueLoginCode(email);
    await sendMail({
      to: email,
      subject: `Your login code for ${config.name}`,
      html: await render(LoginCodeMail({ code })),
    });
    redirect(`/auth/login/verify?email=${encodeURIComponent(email)}`);
  });

export const verifyLoginCodeAction = publicActionClient
  .inputSchema(verifyCodeSchema)
  .action(async ({ parsedInput: { email, code } }) => {
    const user = await redeemLoginCode(email, code);
    if (!user) {
      throw new ActionError(
        "That code is wrong or has expired. Check the email, or ask for a new code.",
      );
    }
    await setSessionCookie(await createSession(user._id));
    redirect("/dashboard");
  });

export const logoutAction = authActionClient.action(async () => {
  const token = await readSessionCookie();
  if (token) {
    await invalidateSessionToken(token);
  }
  await clearSessionCookie();
  redirect("/auth/login");
});
