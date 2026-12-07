import type Stripe from "stripe";
import { describe, expect, it } from "vitest";
import { findOrCreateUser } from "@/lib/auth/users";
import { db } from "../../../tests/helpers/unit";
import {
  grantBusinessSeat,
  hasAccess,
  revokeBusinessSeat,
  syncSubscription,
} from "./core";

const DAY = 24 * 60 * 60;
const now = () => Math.floor(Date.now() / 1000);

function subscription(
  overrides: Partial<Stripe.Subscription> & { periodEnd?: number } = {},
): Stripe.Subscription {
  const { periodEnd = now() + 30 * DAY, ...rest } = overrides;
  return {
    id: "sub_1",
    customer: "cus_1",
    status: "active",
    metadata: {},
    items: {
      data: [
        {
          current_period_end: periodEnd,
          price: { product: "prod_membership" },
        },
      ],
    },
    ...rest,
  } as unknown as Stripe.Subscription;
}

/** A member who has started a checkout, so Stripe knows them as `cus_1`. */
async function seedMember(email = "member@example.test") {
  const user = await findOrCreateUser(email);
  await db.users.updateOne(
    { _id: user._id },
    { $set: { stripeCustomerId: "cus_1" } },
  );
  return user;
}

async function memberByEmail(email: string) {
  const user = await db.users.findOne({ email });
  if (!user) throw new Error(`No member with email ${email}`);
  return user;
}

describe("subscriptions", () => {
  it("gives access while the subscription is active", async () => {
    const user = await seedMember();

    await syncSubscription(subscription());

    expect(await hasAccess(user._id)).toBe(true);
  });

  it("ends access when the subscription is canceled", async () => {
    const user = await seedMember();
    await syncSubscription(subscription());

    await syncSubscription(subscription({ status: "canceled" }));

    expect(await hasAccess(user._id)).toBe(false);
  });

  it("keeps access while Stripe retries a failed payment", async () => {
    const user = await seedMember();

    await syncSubscription(subscription({ status: "past_due" }));

    expect(await hasAccess(user._id)).toBe(true);
  });

  it("ends access when the paid period is over", async () => {
    const user = await seedMember();

    await syncSubscription(subscription({ periodEnd: now() - DAY }));

    expect(await hasAccess(user._id)).toBe(false);
  });

  it("keeps one entitlement however often the subscription syncs", async () => {
    await seedMember();

    await syncSubscription(subscription());
    await syncSubscription(subscription());

    expect(await db.entitlements.countDocuments()).toBe(1);
  });

  it("finds the member by the metadata when the customer is not linked yet", async () => {
    const user = await findOrCreateUser("member@example.test");

    await syncSubscription(
      subscription({ metadata: { userId: user._id.toHexString() } }),
    );

    expect(await hasAccess(user._id)).toBe(true);
  });

  it("ignores a subscription with no member", async () => {
    await syncSubscription(subscription());

    expect(await db.entitlements.countDocuments()).toBe(0);
  });
});

describe("business seats", () => {
  const seat = {
    stripeProductId: "prod_sdm",
    email: "learner@example.test",
    name: "Learner",
  };

  it("creates the learner's account and gives access", async () => {
    await grantBusinessSeat(seat);

    const user = await memberByEmail(seat.email);
    expect(user.name).toBe("Learner");
    expect(await hasAccess(user._id)).toBe(true);
  });

  it("ends access when the seat is revoked", async () => {
    await grantBusinessSeat(seat);

    await revokeBusinessSeat(seat);

    const user = await memberByEmail(seat.email);
    expect(await hasAccess(user._id)).toBe(false);
  });

  it("gives access again when a revoked seat is granted again", async () => {
    await grantBusinessSeat(seat);
    await revokeBusinessSeat(seat);

    await grantBusinessSeat(seat);

    const user = await memberByEmail(seat.email);
    expect(await hasAccess(user._id)).toBe(true);
    expect(await db.entitlements.countDocuments()).toBe(1);
  });

  it("revoking a seat for an unknown email changes nothing", async () => {
    await revokeBusinessSeat(seat);

    expect(await db.users.countDocuments()).toBe(0);
  });

  it("revoking a seat keeps the learner's own subscription", async () => {
    const user = await seedMember(seat.email);
    await syncSubscription(subscription());
    await grantBusinessSeat(seat);

    await revokeBusinessSeat(seat);

    expect(await hasAccess(user._id)).toBe(true);
  });
});
