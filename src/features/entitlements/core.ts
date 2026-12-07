import { ObjectId } from "mongodb";
import type Stripe from "stripe";
import { findOrCreateUser } from "@/lib/auth/users";
import db, { type Entitlement } from "@/lib/db";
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

export async function hasAccess(userId: ObjectId, now = new Date()) {
  const entitlement = await db.entitlements.findOne(
    {
      userId,
      revokedAt: null,
      $or: [{ activeUntil: null }, { activeUntil: { $gt: now } }],
    },
    { projection: { _id: 1 } },
  );
  return entitlement !== null;
}

/** Creates the entitlement or brings it up to date. Safe to repeat. */
async function upsertEntitlement(
  key: Pick<Entitlement, "userId" | "source" | "sourceRef">,
  data: Pick<Entitlement, "stripeProductId" | "activeUntil" | "revokedAt">,
) {
  const now = new Date();
  await db.entitlements.updateOne(
    key,
    { $set: { ...data, updatedAt: now }, $setOnInsert: { createdAt: now } },
    { upsert: true },
  );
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
  const { userId = "" } = subscription.metadata;
  const user =
    (await db.users.findOne({ stripeCustomerId: customerId })) ??
    (ObjectId.isValid(userId)
      ? await db.users.findOne({ _id: new ObjectId(userId) })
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

  await upsertEntitlement(
    { userId: user._id, source: "SUBSCRIPTION", sourceRef: subscription.id },
    {
      stripeProductId: idOf(firstItem.price.product),
      activeUntil: new Date(periodEnd * 1000),
      revokedAt: hasAccessNow ? null : new Date(),
    },
  );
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
  const user = await findOrCreateUser(email, name);

  await upsertEntitlement(
    { userId: user._id, source: "BUSINESS_SEAT", sourceRef: stripeProductId },
    { stripeProductId, activeUntil: null, revokedAt: null },
  );
}

/** Ends access through a company seat. Revoking twice changes nothing. */
export async function revokeBusinessSeat({
  stripeProductId,
  email,
}: Omit<SeatGrant, "name">) {
  const user = await db.users.findOne({ email });
  if (!user) {
    return;
  }

  const now = new Date();
  await db.entitlements.updateOne(
    {
      userId: user._id,
      source: "BUSINESS_SEAT",
      sourceRef: stripeProductId,
      revokedAt: null,
    },
    { $set: { revokedAt: now, updatedAt: now } },
  );
}
