import type Stripe from "stripe";
import { describe, expect, it } from "vitest";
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

const seedMember = () =>
  db.user.create({
    data: { email: "member@example.test", stripeCustomerId: "cus_1" },
  });

describe("subscriptions", () => {
  it("gives access while the subscription is active", async () => {
    const user = await seedMember();

    await syncSubscription(subscription());

    expect(await hasAccess(user.id)).toBe(true);
  });

  it("ends access when the subscription is canceled", async () => {
    const user = await seedMember();
    await syncSubscription(subscription());

    await syncSubscription(subscription({ status: "canceled" }));

    expect(await hasAccess(user.id)).toBe(false);
  });

  it("keeps access while Stripe retries a failed payment", async () => {
    const user = await seedMember();

    await syncSubscription(subscription({ status: "past_due" }));

    expect(await hasAccess(user.id)).toBe(true);
  });

  it("ends access when the paid period is over", async () => {
    const user = await seedMember();

    await syncSubscription(subscription({ periodEnd: now() - DAY }));

    expect(await hasAccess(user.id)).toBe(false);
  });

  it("keeps one entitlement however often the subscription syncs", async () => {
    await seedMember();

    await syncSubscription(subscription());
    await syncSubscription(subscription());

    expect(await db.entitlement.count()).toBe(1);
  });

  it("finds the member by the metadata when the customer is not linked yet", async () => {
    const user = await db.user.create({
      data: { email: "member@example.test" },
    });

    await syncSubscription(subscription({ metadata: { userId: user.id } }));

    expect(await hasAccess(user.id)).toBe(true);
  });

  it("ignores a subscription with no member", async () => {
    await syncSubscription(subscription());

    expect(await db.entitlement.count()).toBe(0);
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

    const user = await db.user.findUniqueOrThrow({
      where: { email: seat.email },
    });
    expect(user.name).toBe("Learner");
    expect(await hasAccess(user.id)).toBe(true);
  });

  it("ends access when the seat is revoked", async () => {
    await grantBusinessSeat(seat);

    await revokeBusinessSeat(seat);

    const user = await db.user.findUniqueOrThrow({
      where: { email: seat.email },
    });
    expect(await hasAccess(user.id)).toBe(false);
  });

  it("gives access again when a revoked seat is granted again", async () => {
    await grantBusinessSeat(seat);
    await revokeBusinessSeat(seat);

    await grantBusinessSeat(seat);

    const user = await db.user.findUniqueOrThrow({
      where: { email: seat.email },
    });
    expect(await hasAccess(user.id)).toBe(true);
    expect(await db.entitlement.count()).toBe(1);
  });

  it("revoking a seat for an unknown email changes nothing", async () => {
    await revokeBusinessSeat(seat);

    expect(await db.user.count()).toBe(0);
  });

  it("revoking a seat keeps the learner's own subscription", async () => {
    const user = await db.user.create({
      data: { email: seat.email, stripeCustomerId: "cus_1" },
    });
    await syncSubscription(subscription());
    await grantBusinessSeat(seat);

    await revokeBusinessSeat(seat);

    expect(await hasAccess(user.id)).toBe(true);
  });
});
