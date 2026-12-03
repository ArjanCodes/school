import { randomBytes } from "node:crypto";
import { inject } from "vitest";

const databaseUrl = (name: string) => {
  const url = new URL(inject("mongoUri"));
  url.pathname = `/${name}`;
  return url.toString();
};

// Each test file gets its own database. The integration keys are dummies:
// unit tests call no outside service.
Object.assign(process.env, {
  DATABASE_URL: databaseUrl(`unit_${randomBytes(6).toString("hex")}`),
  STRIPE_SECRET_KEY: "sk_test_fake",
  STRIPE_WEBHOOK_SECRET: "whsec_fake",
  STRIPE_MEMBERSHIP_PRICE_ID: "price_fake",
  SCALEWAY_ACCESS_KEY: "SCWXXXXXXXXXXXXXXXXX",
  SCALEWAY_SECRET_KEY: "00000000-0000-4000-8000-000000000000",
  SCALEWAY_PROJECT_ID: "00000000-0000-4000-8000-000000000001",
  SCALEWAY_ORGANIZATION_ID: "00000000-0000-4000-8000-000000000002",
  BUSINESS_PORTAL_API_KEY: "test-key-that-is-at-least-32-characters-long",
});
