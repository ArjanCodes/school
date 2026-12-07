# ArjanCodes School

The home of [Software Design Mastery](https://school.arjancodes.com): video lessons, quizzes, exercises and a community for members. It replaces Kajabi.

Members get access in two ways:

- **Their own subscription**, paid with Stripe Checkout and managed in the Stripe customer portal.
- **A company seat**, bought in the [B2B portal](https://business.arjancodes.com). The portal tells the school when a seat is assigned or removed.

## Getting started

Prerequisites: [Node.js](https://nodejs.org/) 26 (see `.node-version`) and [pnpm](https://pnpm.io/) 10. The repo pins the exact pnpm version in `packageManager`, so `corepack enable` selects it.

```bash
pnpm install
cp .env.example .env   # fill in the values
pnpm dev               # creates the collections and indexes it misses
```

Open [http://localhost:3000](http://localhost:3000). To receive Stripe webhooks locally, run `stripe listen --forward-to localhost:3000/api/stripe --events checkout.session.completed,customer.subscription.created,customer.subscription.updated,customer.subscription.deleted` and put the signing secret it prints in `STRIPE_WEBHOOK_SECRET` (`stripe listen --print-secret` prints it on its own).

## Architecture

A Next.js monolith on MongoDB, built the same way as the B2B portal, except that it talks to the database through the MongoDB driver instead of Prisma (`src/lib/db.ts` has the collections, their types and their indexes). Server components read data, server actions change it, and each domain lives in its own folder under `src/features/` (see `src/features/README.md`).

```mermaid
flowchart LR
  member([Member]) -->|login code, checkout| school[School]
  school -->|Checkout, customer portal| stripe[(Stripe)]
  stripe -->|subscription webhooks| school
  portal[B2B portal] -->|PUT / DELETE /api/internal/grants| school
  school -->|login codes| scaleway[Scaleway email]
  school --> mongo[(MongoDB: school database)]
```

### Login

Members log in with a one-time code sent to their email. There are no passwords, so nobody has to bring one over from Kajabi. Codes are 8 characters, expire after 15 minutes, work once, and stop working after 5 wrong guesses. Codes and session tokens are stored only as SHA-256 hashes.

### Access

Every reason a member has access is an `Entitlement`: a subscription or a company seat. `hasAccess` in `src/features/entitlements/core.ts` is the one place that decides access.

- **Subscriptions:** the Stripe webhook (`/api/stripe`) reads the subscription fresh from Stripe and mirrors its status and paid period. Access stays open while Stripe retries a failed payment, and ends when the subscription is canceled or unpaid.
- **Company seats:** the B2B portal calls `/api/internal/grants` with a shared key (`BUSINESS_PORTAL_API_KEY`):

  ```http
  PUT /api/internal/grants      # assign a seat: creates the learner's account if needed
  DELETE /api/internal/grants   # remove the seat
  Authorization: Bearer <BUSINESS_PORTAL_API_KEY>
  Content-Type: application/json

  { "stripeProductId": "prod_...", "email": "learner@example.com", "name": "Optional name" }
  ```

  Both return `204` and are safe to repeat.

## Commands

| Command          | What it does                                               |
| ---------------- | ---------------------------------------------------------- |
| `pnpm dev`       | Development server on port 3000                            |
| `pnpm verify`    | Lint, typecheck and unit tests, as CI runs them            |
| `pnpm test`      | Unit tests against an in-memory MongoDB (no `.env` needed) |
| `pnpm lint`      | Biome (with the rules in `lint/`) and knip                 |
| `pnpm build`     | Production build                                           |
| `pnpm dev:email` | Preview the email templates on port 3001                   |

## Roadmap

The plan, in order, with what is done: [docs/roadmap.md](docs/roadmap.md). The reasons behind it are in [docs/decisions.md](docs/decisions.md). Bugs, features and chores are tracked in [GitHub issues](https://github.com/ArjanCodes/school/issues).
