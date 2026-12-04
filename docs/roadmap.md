# Roadmap

The order of the work. Why it is in this order, and when that changed, is
in [decisions.md](decisions.md). Concrete work is tracked in GitHub issues;
an item that has one shows its number.

Where we are (2026-12-03): step 1 is done, and from step 2 the databases,
email and both deploys. The devserver and production run and you can log
in, but Stripe is not connected: both start with placeholders for it. Next
is Stripe in test mode, and from step 7 the question to Kajabi about moving
the saved cards, because the answer takes weeks and decides how members
move over.

Finished items are kept to one line, with the commits or PRs where the
details are. How things work is in the [README](../README.md) and
`AGENTS.md`.

## 1. Foundation — done

- [x] **Project setup** like the B2B portal: Next.js, Prisma on MongoDB,
      shadcn/ui, lint rules, unit tests on an in-memory MongoDB, the
      quality workflow and agent skills (f123a5a).
- [x] **Login by emailed code**, with sessions (f123a5a).
- [x] **Entitlements**: one place that decides who has access (f123a5a).
- [x] **Subscriptions**: Stripe Checkout, the customer portal and the
      webhook (f123a5a).
- [x] **Company seats**: the grants API the B2B portal will call (f123a5a).

## 2. Running it for real

This step puts the scaffold on a server with real services, and gives it
the same safety net the portal has.

- [x] **Databases** on the shared MongoDB cluster: `school-dev` and
      `school`, each with a user that can reach only that database.
- [x] **Email**: login codes sent from `school@arjancodes.com` (#3).
- [x] **Devserver on Cloud Run**, at `school-dev.arjancodes.com`, deployed
      when a push to `main` changes the app (#2, #3, #6).
- [x] **Production on Cloud Run**, at `school.arjancodes.com`, deployed by
      a GitHub release, with the `release` skill (#4, #5).
- [ ] **Stripe in test mode.** The membership product and price, the
      webhook endpoint, the customer portal's settings, and Stripe Tax on.
      Their secrets replace the placeholders in `devserver.yaml`. Then the
      first full run by hand: log in, subscribe, cancel.
- [ ] **Stripe in live mode**, and the key the B2B portal calls the grants
      API with. Their secrets replace the placeholders in `release.yaml`.
- [ ] **Required checks on `main`.** The repo is public, so branch
      protection with required status checks is free.
- [ ] **Sandbox.** Fakes of Stripe and Scaleway, a seeded copy of the app
      and `sandbox:shots`, as in the portal. With it the `sandbox` skill,
      and base URL overrides for the two integrations.
- [ ] **End-to-end tests** on the sandbox, in CI: log in, subscribe, lose
      access, a seat granted and revoked.
- [ ] **`DESIGN.md` and the `ui-audit` skill.** The design tokens and the
      component list, taken from the portal, and the audit of pages for
      accessibility and security headers.
- [ ] **Backups before paying members.** Move the cluster from Flex to M10
      for point-in-time restore. Flex has one snapshot a day. This covers
      the B2B portal too.

## 3. Courses

What members come for. Video is on Mux; the lessons, their order and each
member's progress are in the database.

- [ ] **Courses, modules and lessons.** The model, the course overview and
      the lesson page, behind `hasAccess`.
- [ ] **Video.** Mux with signed playback, so only members can watch, and
      the Mux player. Captions from Mux.
- [ ] **Check video quality first.** Upload one lesson at Mux's free
      "basic" quality and read the code on screen. If it is soft, use
      "plus" for the upload (about $75 once for 40 hours).
- [ ] **Upload script** for the original video files: it uploads each one
      to Mux and stores the playback id on its lesson.
- [ ] **Progress.** Lessons marked as watched, "continue where you left
      off", and progress per course.
- [ ] **Authoring.** An admin area to add and order courses, modules and
      lessons, with the lesson text in Markdown.

## 4. Quizzes and exercises

- [ ] **Quizzes.** Questions with answers per lesson, checked on the
      server, with the member's result kept.
- [ ] **Exercises.** A text assignment, sometimes with code to start from
      and a code editor to work in. Submissions are kept per member.
- [ ] **AI feedback on a submission.** Later: an LLM reads the submission
      against the exercise and answers with feedback.

## 5. Community

Built in, so members stay in one place.

- [ ] **Spaces and threads.** A few spaces, threads in them, replies, and
      Markdown with code blocks.
- [ ] **Discussion per lesson.** A thread under each lesson.
- [ ] **Profiles.** A name and picture, and what a member has posted.
- [ ] **Notifications.** A reply to your thread, in the app and by email,
      with a way to turn the emails off.
- [ ] **Moderation.** Admins edit, hide and delete; members report a post.

## 6. The B2B portal switches to the school

A change in `ArjanCodes/b2b-portal`, tracked there. It can only ship when
the courses its seats give access to are in the school.

- [ ] **Which seat opens what.** Today a seat is a Stripe product with a
      Kajabi offer id. Decide how a product maps to what it opens here: the
      whole school or one course.
- [ ] **A school client in the portal** in place of the Kajabi one: its
      grant and revoke calls go to `/api/internal/grants` with the shared
      key. Its fake and its fulfillment models change with it.
- [ ] **Welcome email** for a learner whose company assigned them a seat,
      with how to log in.
- [ ] **Existing seats.** Grant every seat that is assigned today, once,
      at the switch.

## 7. Migration from Kajabi

- [ ] **Ask Kajabi about the saved cards.** Subscriptions run on Kajabi
      Payments, so the cards are not in our Stripe account. Ask whether
      Kajabi will export them to Stripe. Do this now: such a migration
      takes weeks.
- [ ] **Decide how members move.** With the cards: subscriptions are
      recreated in Stripe and nobody pays twice. Without: members subscribe
      again on the school, at their current price, and their Kajabi
      subscription runs out its paid period.
- [ ] **Import members.** Accounts by email, with an entitlement until the
      end of what they paid for on Kajabi. Nobody needs a password.
- [ ] **Import progress**, if Kajabi exports it.
- [ ] **Both running side by side** for a short period, with the school on
      its devserver address, and a few members trying it.
- [ ] **The switch.** The announcement goes out, with
      `school.arjancodes.com` as the address, and Kajabi is cancelled once
      the last paid period there has ended.
