import type Stripe from "stripe";
import db from "@/lib/db";
import { logger } from "@/lib/helpers/logger";

/**
 * Stripe statuses that keep access. `past_due` stays open while Stripe
 * retries the payment; when the retries run out Stripe moves the
 * subscription to `canceled` or `unpaid` and access ends.
 */
const ACCESS_STATUSES: ReadonlySet<Stripe.Subscription.Status> = new Set([
  "active",
  "trialing",
  "past_due",
]);

export async function hasAccess(userId: string, now = new Date()) {
  const entitlement = await db.entitlement.findFirst({
    where: {
      userId,
      revokedAt: null,
      OR: [{ activeUntil: null }, { activeUntil: { gt: now } }],
    },
    select: { id: true },
  });
  return entitlement !== null;
}

const idOf = (value: string | { id: string }) =>
  typeof value === "string" ? value : value.id;

/**
 * Mirrors a Stripe subscription onto the member's entitlement. Pass the
 * subscription as Stripe has it now, not the copy inside a webhook event:
 * events arrive out of order, and the current state makes every delivery
 * safe to repeat.
 */
export async function syncSubscription(subscription: Stripe.Subscription) {
  const customerId = idOf(subscription.customer);
  const user =
    (await db.user.findFirst({ where: { stripeCustomerId: customerId } })) ??
    (subscription.metadata.userId
      ? await db.user.findUnique({
          where: { id: subscription.metadata.userId },
        })
      : null);

  if (!user) {
    logger.error(
      `No member for Stripe customer ${customerId} (subscription ${subscription.id})`,
    );
    return;
  }

  const items = subscription.items.data;
  const firstItem = items[0];
  if (!firstItem) {
    logger.error(`Subscription ${subscription.id} has no items`);
    return;
  }

  const hasAccessNow = ACCESS_STATUSES.has(subscription.status);
  const periodEnd = Math.max(...items.map((item) => item.current_period_end));
  const data = {
    stripeProductId: idOf(firstItem.price.product),
    activeUntil: new Date(periodEnd * 1000),
    revokedAt: hasAccessNow ? null : new Date(),
  };

  await db.entitlement.upsert({
    where: {
      userId_source_sourceRef: {
        userId: user.id,
        source: "SUBSCRIPTION",
        sourceRef: subscription.id,
      },
    },
    create: {
      userId: user.id,
      source: "SUBSCRIPTION",
      sourceRef: subscription.id,
      ...data,
    },
    update: data,
  });
}

type SeatGrant = { stripeProductId: string; email: string; name?: string };

/**
 * Gives a learner access through a company seat from the B2B portal. The
 * learner gets an account if they have none, and repeating a grant changes
 * nothing.
 */
export async function grantBusinessSeat({
  stripeProductId,
  email,
  name,
}: SeatGrant) {
  const user = await db.user.upsert({
    where: { email },
    create: { email, name },
    update: {},
  });
  const data = { stripeProductId, activeUntil: null, revokedAt: null };

  await db.entitlement.upsert({
    where: {
      userId_source_sourceRef: {
        userId: user.id,
        source: "BUSINESS_SEAT",
        sourceRef: stripeProductId,
      },
    },
    create: {
      userId: user.id,
      source: "BUSINESS_SEAT",
      sourceRef: stripeProductId,
      ...data,
    },
    update: data,
  });
}

/** Ends access through a company seat. Revoking twice changes nothing. */
export async function revokeBusinessSeat({
  stripeProductId,
  email,
}: Omit<SeatGrant, "name">) {
  const user = await db.user.findUnique({ where: { email } });
  if (!user) {
    return;
  }

  await db.entitlement.updateMany({
    where: {
      userId: user.id,
      source: "BUSINESS_SEAT",
      sourceRef: stripeProductId,
      revokedAt: null,
    },
    data: { revokedAt: new Date() },
  });
}
