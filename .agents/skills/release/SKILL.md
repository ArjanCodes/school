---

name: release
description: How to release a new version of the school to production — check main and its devserver deploy, pick the version, write the notes, publish the GitHub release and watch the production deploy. Use when asked to release, ship or publish a new version, or to prepare one.
---

# Releasing the school

Publishing a GitHub release deploys production: `.github/workflows/release.yaml`
copies the devserver image of the release's commit to production on Cloud
Run (and builds from source only when that image is missing). These are
the steps around it.

**Publish only when the maintainer asked for a release** ("do a release",
"release it", "ship it"). That request is the go-ahead: no further
confirmation needed. Asked only to prepare one, stop at the draft (step 3).

## 1. Check main

- `git fetch origin`. The release is the commit `origin/main` is at now:
  note its SHA (`git rev-parse origin/main`) and release exactly that.
- The runs for that commit passed: `gh run list --commit <sha>` shows the
  quality checks and the devserver deploy. If one is still running, wait
  for it (`gh run watch <id> --exit-status`). A failed run stops the
  release: report it, don't release around it. A commit that changed only
  docs or skills has no devserver deploy: production then builds its image
  from source, with the same contents as the devserver's last image.
- Anything members or admins would notice since the last release? If not
  (docs, chores, tests only), don't release; say so.
- Did the indexes in `src/lib/db.ts` change since the last release? The
  app creates the ones it misses when it starts, and leaves the ones that
  exist alone. A changed or removed index is done by hand in the
  production database: tell the maintainer before the release. A new
  unique index stops the app from starting when the data has duplicates,
  so check for those first.

## 2. Pick the version

- `gh release list -L 1` is the last release; `gh api
  repos/ArjanCodes/school/compare/<tag>...<sha> --jq
  '.commits[].commit.message | split("\n")[0]'` lists what came since.
  With no release yet, the first one is `v0.1.0`.
- **Minor** (0.2.0 → 0.3.0) when any feature or change in behaviour went
  in, **patch** (0.2.0 → 0.2.1) for fixes and upkeep only, **major** only
  when the maintainer says so.
- Tags are `vX.Y.Z`. The `version` in `package.json` is not kept in step
  with them; leave it.

## 3. Draft the release

```sh
gh release create vX.Y.Z --draft --target <sha> --title vX.Y.Z \
  --generate-notes
```

- Always create it as a draft first, with `--target` the checked SHA (not
  `main`, which may have moved since).
- `--generate-notes` writes "What's Changed" from the merged PRs. Read it
  (`gh release view vX.Y.Z`): if there are many dependency bumps and
  chores, drop them from the list (`gh release edit vX.Y.Z --notes-file
  <file>`), so each line is about what changed for members or admins.
- The repository is public, and so are the notes: no member data in them.
- Only asked to prepare? Give the maintainer the draft's link (`gh release
  view vX.Y.Z --json url`) and the notes, and stop here.

## 4. Publish

```sh
gh release edit vX.Y.Z --draft=false --latest
```

## 5. Check the deploy

- `gh run list --workflow release.yaml -L 1`, then `gh run watch <id>
  --exit-status` (a few minutes when it promotes the image).
- The build job's log says whether it promoted the devserver image or
  built from source. Building from source means the image of that commit
  was missing: say so in your report, unless the devserver skipped that
  commit (step 1).
- `curl -sI https://school.arjancodes.com/auth/login` answers 200.
- A 403 from "Google Frontend" on a service that was just created means
  nobody may call it yet: the maintainer allows public access once, in the
  Cloud Run console or with `gcloud run services add-iam-policy-binding
  <service> --region=europe-west1 --member=allUsers
  --role=roles/run.invoker`. The workflows don't: asking for it in the
  deploy had no effect.
- Report the version, the release's link and the notes.

## When it fails

Never move or reuse a published tag: production may already run it. Fix
the cause in a PR, and release the next patch version. A deploy that
failed leaves the previous version running: say so, and don't retry the
workflow without the maintainer.
