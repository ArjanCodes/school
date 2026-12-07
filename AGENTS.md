# School

The ArjanCodes school at school.arjancodes.com: Software Design Mastery's video lessons, quizzes, exercises and community, paid for with a Stripe subscription or through a company seat bought in the B2B portal. It replaces Kajabi.
Next.js 16 (App Router, server actions), React 19, MongoDB through its official driver, Tailwind 4 with shadcn/ui. Integrations: Stripe (subscriptions), Scaleway (email). Video (Mux) comes with the courses.

The stack, tooling and conventions follow `ArjanCodes/b2b-portal`. When in doubt about how something is done here, look at how the portal does it. One difference: the portal reads and writes MongoDB through Prisma, the school through the driver (`src/lib/db.ts`).

Skills for the work in this repo are in `.agents/skills/` (`.claude/skills` links there). Start with `school-guidelines`.

## Commands

The repo pins pnpm in `packageManager`. Use `corepack enable`, or `npx -y pnpm@10.33.4 <command>` where corepack is missing.

- Install: `pnpm install`. Nothing is generated.
- Dev: `pnpm dev` (port 3000). Needs a filled `.env` from `.env.example`; `src/instrumentation.ts` throws on startup if a value is missing.
- Verify: `pnpm verify` runs lint, typecheck and unit tests in CI order and stops at the first failure. Work is done when it passes.
- Lint: `pnpm lint` (Biome with the GritQL rules in `lint/`, then knip for unused files, exports and dependencies). Format: `pnpm format`.
- Unit tests: `pnpm test` (Vitest, `src/**/*.test.ts`). No env needed: the run boots one in-memory MongoDB and each test file gets its own database. Import `db` from `tests/helpers/unit` in tests that touch the database; it empties the database before each test. Name those files `*.mongo.test.ts`.
- Build: `pnpm build`. Set `DATABASE_URL=test` when building without an `.env`, as CI does.
- Email preview: `pnpm dev:email` (port 3001).

## Structure

- `src/features/<domain>/`: one vertical per domain (`auth`, `entitlements`, `billing`). Read `src/features/README.md` before you add files.
- `src/app/auth` is login, `src/app/dashboard` the member area, `src/app/api/stripe` the Stripe webhook, `src/app/api/internal/grants` the API the B2B portal calls for seats.
- `src/lib/`: shared infra (sessions in `auth/`, `safe-action.ts`, integration clients, logger, rate limit).
- `src/emails/`: React Email templates. They use `src/lib/email-theme.ts` for colours.
- `docs/`: `roadmap.md` is the plan, in order, with what is done. `decisions.md` has the reasons behind it, newest first.

## How access works

- Access is decided in one place: `hasAccess` in `src/features/entitlements/core.ts`, over the `Entitlement` collection.
- A member's own subscription: the Stripe webhook reads the subscription as Stripe has it now and mirrors it with `syncSubscription`. Never trust the copy inside the event: events arrive out of order and are redelivered.
- A company seat: the B2B portal calls `PUT` / `DELETE /api/internal/grants` with `{ stripeProductId, email, name }` and the shared `BUSINESS_PORTAL_API_KEY`. These replace its Kajabi grant and revoke calls.
- Every write to entitlements must be safe to repeat.

## Conventions and gotchas

- Next.js 16 differs from older versions. Read the guide in `node_modules/next/dist/docs/` before you use a Next API. `agentRules: false` in `next.config.ts` stops `next dev` from writing this rule into `AGENTS.md`.
- Login is by emailed code only: there are no passwords. Codes and session tokens are stored as SHA-256 hashes.
- Mutations use next-safe-action through `publicActionClient` (rate limited, for logged-out flows) or `authActionClient` from `src/lib/safe-action.ts`.
- `.gitignore` ignores `*.js`. Write config and code as `.ts` or `.mjs`.
- The database: `src/lib/db.ts` has the collections (`db.users`, `db.entitlements`, ...), the type of each document and the indexes. There is no schema file. A new index goes in the list there, with a name: the app creates the missing ones when it starts (`ensureIndexes`), and the tests use the same list.
- Nothing fills in defaults or timestamps: the code that inserts a document sets every field (`findOrCreateUser` in `src/lib/auth/users.ts` for a member). Make a write safe to repeat with one `updateOne` or `findOneAndUpdate` and `upsert: true`, not a read followed by a write.
- An optional field left `undefined` is not stored, and a filter on `field: null` matches both null and a missing field. A unique index on an optional field treats every missing value as a duplicate, so don't add one (see `stripeCustomerId`).
- An id is an `ObjectId`, except a session's, which is the hash of its token. Compare ids with `.equals()`, and turn one into a string (`toHexString()`) only where it leaves the app, as in Stripe's metadata. A document can't go to a client component as it is, because of its `ObjectId`: pass the fields the component needs.
- `stripe` and `@scaleway/sdk*` are pinned to the B2B portal's versions. The Stripe API version is set in `src/lib/integrations/stripe.ts`.
- Stripe Checkout uses automatic tax and tax ID collection, so Stripe Tax must be on in the account.
- This repo is public. Never commit secrets, and keep member data (names, emails, invoices) out of issues, PRs, tests and logs.

## Shipping

- `quality.yaml`: lint, typecheck, unit tests and build on every PR and push to `main`.
- `devserver.yaml`: a push to `main` builds a Docker image and deploys the devserver to Cloud Run (service `school-dev`), as the portal does. A push that changes only Markdown, `docs/`, skills or the other workflows deploys nothing (`paths-ignore` in the workflow).
- `release.yaml`: publishing a GitHub release deploys production to Cloud Run (service `school`). It copies the devserver image of the release commit and builds from source when that image is missing, as it is for a commit the devserver skipped. So the image build must take no input that differs per environment: no build arguments, and all config at runtime.
- Secrets come from Google Secret Manager. The workflows hold only their names and decide every value on the service, so a value set by hand in Cloud Run is gone after the next deploy. Stripe and the portal key are placeholders in both until Stripe is set up.
- A new Cloud Run service answers 403 until the maintainer allows public access on it, once. A deploy needs no database step: the app creates the indexes it misses when it starts. It does not change or remove an index that exists; that is done by hand in the database.
- Agents never deploy or push to `main` by hand. They merge their PRs once CI passes (which deploys the devserver) and publish a release only when the maintainer asks for one, following the `release` skill.
