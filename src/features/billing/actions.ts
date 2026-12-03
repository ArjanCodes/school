"use server";

import { redirect } from "next/navigation";
import { ActionError, authActionClient } from "@/lib/safe-action";
import { createBillingPortalUrl, createMembershipCheckoutUrl } from "./stripe";

export const startCheckoutAction = authActionClient.action(async ({ ctx }) => {
  redirect(await createMembershipCheckoutUrl(ctx.user));
});

export const openBillingPortalAction = authActionClient.action(
  async ({ ctx }) => {
    if (!ctx.user.stripeCustomerId) {
      throw new ActionError("You have no billing details yet.");
    }
    redirect(await createBillingPortalUrl(ctx.user.stripeCustomerId));
  },
);
