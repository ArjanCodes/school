# features/

Feature-first verticals. One folder per domain concept, so changing a feature
touches one place instead of scattered `actions/`, `validations/` and `lib/`
folders. The layout follows the B2B portal.

## What lives in a feature

Files are **emergent**: create only what has content.

| File          | Holds                                                                     |
| ------------- | ------------------------------------------------------------------------- |
| `core.ts`     | surface-agnostic business operations and rules, and their database access |
| `actions.ts`  | next-safe-action mutations (`"use server"`)                               |
| `stripe.ts`   | this feature's calls to Stripe (through `src/lib/integrations/stripe`)    |
| `schema.ts`   | zod validation                                                            |
| `components/` | forms, buttons and other UI for the feature                               |
| `types.ts`    | shared feature types, if any                                              |

Split database access into a `db.ts` once `core.ts` holds rules worth reading on
their own.

## The features

- `auth`: login codes, logging in and out. Sessions are in `src/lib/auth/`.
- `entitlements`: who has access, and why. The one place access is decided.
  Subscriptions and B2B portal seats both end up here.
- `billing`: Stripe Checkout, the customer portal and the webhook's reads.

## Rules

- `core.ts` imports no surface: no `next/*`, no actions, no route handlers.
- Only `src/features/<domain>/stripe.ts` and the webhook route import the
  Stripe client (`no-raw-stripe-import`).
- Features talk through exported functions, not through each other's
  collections.
