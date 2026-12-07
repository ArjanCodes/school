# Decisions

Decisions that shaped the [roadmap](roadmap.md) or the product, newest
first, with the reason for each. How something works goes in the
[README](../README.md) and `AGENTS.md`; this file is for the order of the
work and the choices behind it.

Add an entry when the plan changes: what was decided, why, and what moved.

## 2026-12-07: The MongoDB driver, not Prisma

The school followed the B2B portal onto Prisma. Prisma 7 does not support
MongoDB, version 6 had its last release in April 2026, and Prisma 8 has
MongoDB only in early access. That is a version that no longer moves, with
a client to generate before anything builds and a schema to push by hand
to every database.

The school now uses the official MongoDB driver, with the types of its
documents written in TypeScript (#11). It is the first of the ArjanCodes
apps on MongoDB to switch, because it is the smallest: four collections,
and no courses yet. The newsletter platform starts on the driver. The
portal stays on Prisma until this has run for a while.

What it changes:

- **No migration.** The documents and the indexes keep the shape and the
  names Prisma gave them, so the devserver's and production's databases
  work as they are.
- **The app creates its indexes when it starts.** Nobody pushes a schema
  to a database any more.
- **Writes that must be safe to repeat are one database command.** With
  Prisma an upsert was a read followed by a write.
- **The school no longer matches the portal here,** which the decision
  below wanted. Sessions, Stripe, email, the lint rules and the deploys
  are still the same in both.

## 2026-12-03: Both servers first, Stripe after

The roadmap had Stripe in test mode before the first deploy. The devserver
and production came first instead, so that every later change is tried on
a server from the day it merges. Until Stripe is set up, both start with
placeholders for it: a fixed value for the key and the price, and a random
value on every deploy for the webhook secret and the portal key, so the
webhook and the grants API reject every call. `school.arjancodes.com`
already points to production: you can log in there, and subscribing does
not work yet.

## 2026-12-03: The repository is public

The B2B portal's repository is private. This one is public: nothing in the
code is a secret, required status checks on `main` and Actions minutes are
free for a public repository, and the code can serve as an example in the
courses. Course content and videos are in the database and on Mux, not in
the repository. The cost: secrets stay in the environment, and member data
stays out of issues, PRs, tests and logs.

## 2026-12-03: The community is built in

A separate tool such as Discourse or Circle with single sign-on would be
less work. Built in, a discussion sits under the lesson it is about and
members have one account and one place to be. It is step 5, after courses
and exercises, so the first version can be small.

## 2026-12-03: Login by emailed code, no passwords

Kajabi does not export passwords, so every member would have had to reset
theirs on the first visit. With a code sent by email nobody has a password
to move, to forget or to leak. Learners who get a company seat log in the
same way, with no invitation to accept.

## 2026-12-03: Video on Mux

Compared for about 300 members watching two hours a month, of a library of
about 40 hours:

- **Mux:** about $7 a month. The first 100,000 minutes delivered each
  month are free, so only storage costs. Captions and signed playback are
  included, and it has a player for React.
- **Bunny Stream:** about $7 to $12 a month. Captions are a separate
  product.
- **Cloudflare Stream:** about $51 a month ($5 per 1,000 minutes stored,
  $1 per 1,000 delivered).

Mux it is. Its free "basic" quality may be soft for code on screen, which
the roadmap checks before the upload (step 3).

## 2026-12-03: MongoDB, on the cluster the B2B portal uses

Postgres fits this data better: members, progress, submissions, threads.
But companies buy school access in the B2B portal, and the portal is on
MongoDB with Prisma. One cluster and one way to work with data across both
apps is worth more than the better fit. The school has its own database and
its own database user there, and the apps talk through the grants API, not
through each other's collections.

The cluster is on the Flex tier, which has one snapshot a day and no
point-in-time restore. It moves to M10 before paying members arrive
(step 2).

## 2026-12-03: The same stack as the B2B portal

The first plan was Next.js on Vercel with Postgres on Neon, Better Auth and
Resend. The B2B portal already runs Next.js with Prisma on MongoDB, its own
session code, Scaleway for email and Docker on Cloud Run, with lint rules,
fakes, a sandbox and agent skills around it. The school follows the portal,
so both are built, tested and deployed the same way and what is learned in
one carries to the other. Cloud Run also costs less than Vercel's $20 a
month at this size.

## 2026-12-03: Replace Kajabi with our own app

Software Design Mastery moves from Kajabi to an app of our own at
school.arjancodes.com: video lessons, quizzes, exercises and a community,
paid with a Stripe subscription in our own Stripe account. The B2B portal
then grants access here, not in Kajabi.
