import type { User } from "@prisma/client";
import { config } from "@/config";
import db from "@/lib/db";
import stripe from "@/lib/integrations/stripe";

async function ensureCustomer(user: User): Promise<string> {
  if (user.stripeCustomerId) {
    return user.stripeCustomerId;
  }

  const customer = await stripe.customers.create(
    {
      email: user.email,
      name: user.name ?? undefined,
      metadata: { userId: user.id },
    },
    { idempotencyKey: `customer-${user.id}` },
  );
  await db.user.update({
    where: { id: user.id },
    data: { stripeCustomerId: customer.id },
  });
  return customer.id;
}

export async function createMembershipCheckoutUrl(user: User): Promise<string> {
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: await ensureCustomer(user),
    client_reference_id: user.id,
    line_items: [
      { price: process.env.STRIPE_MEMBERSHIP_PRICE_ID, quantity: 1 },
    ],
    subscription_data: { metadata: { userId: user.id } },
    allow_promotion_codes: true,
    automatic_tax: { enabled: true },
    customer_update: { address: "auto", name: "auto" },
    tax_id_collection: { enabled: true },
    success_url: `${config.url}/dashboard?checkout=success`,
    cancel_url: `${config.url}/dashboard`,
  });

  if (!session.url) {
    throw new Error(`Checkout session ${session.id} has no URL`);
  }
  return session.url;
}

export async function createBillingPortalUrl(customerId: string) {
  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${config.url}/dashboard`,
  });
  return session.url;
}

export function retrieveSubscription(id: string) {
  return stripe.subscriptions.retrieve(id);
}

export function constructWebhookEvent(body: string, signature: string) {
  return stripe.webhooks.constructEvent(
    body,
    signature,
    process.env.STRIPE_WEBHOOK_SECRET,
  );
}
