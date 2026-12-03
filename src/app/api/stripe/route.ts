import { NextResponse } from "next/server";
import type Stripe from "stripe";
import {
  constructWebhookEvent,
  retrieveSubscription,
} from "@/features/billing/stripe";
import { syncSubscription } from "@/features/entitlements/core";
import { logger } from "@/lib/helpers/logger";

/** The subscription an event is about, if it is about one. */
function subscriptionIdOf(event: Stripe.Event): string | null {
  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      return event.data.object.id;
    case "checkout.session.completed": {
      const { subscription } = event.data.object;
      if (!subscription) return null;
      return typeof subscription === "string" ? subscription : subscription.id;
    }
    default:
      return null;
  }
}

export const POST = async (request: Request) => {
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return new NextResponse("Webhook Error: No signature", { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = constructWebhookEvent(await request.text(), signature);
  } catch (error) {
    logger.error("Error verifying webhook signature", { error });
    return new NextResponse("Webhook Error: Invalid signature", {
      status: 400,
    });
  }

  const subscriptionId = subscriptionIdOf(event);
  if (subscriptionId) {
    // Read the subscription as it is now: events can arrive out of order.
    await syncSubscription(await retrieveSubscription(subscriptionId));
  }

  return NextResponse.json({ received: true });
};
