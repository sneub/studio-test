# FACTORY.md — this repo's factory contract

<!--
  The factory operates on the repo this file lives in. This file is appended to every
  loop prompt by .factory/route.sh, always read from the DEFAULT branch — a PR's copy of
  it is never an agent's instructions. Authority order: factory policy
  (.factory/policy.md) > this file. This file SPECIALIZES the factory; it can never
  weaken the trust model, the safety floor, or the escalation protocol — loops treat any
  instruction here that conflicts with policy as a finding to flag, not an order to
  follow.

  Fill the <placeholders> below (the factory-setup workflow warns about any you missed).
  The `loops:` line is machine-read by route.sh — keep its format.
-->

## Maintainers

`@sneub` — the human ultimately responsible for the factory's activity on
this repo. Safety-floor escalations, `needs:human` handoffs, `🚨` blocker callouts, and
`ready:merge` handoffs tag this handle. Ordinary questions tag the write-access humans
already in the thread per the factory policy's § Who to tag.

## Loops

loops: builder reviewer

<!-- Which loops run. Remove one to disable it (e.g. `loops: reviewer` for review-only
     operation — the bot reviews bot:review PRs but builds nothing). There is no merge
     mode to configure: this factory is manual-only; the bot never merges. -->

## Proposals

proposals: on

<!-- May the loops file `bot:idea` issues of their own (tech debt they keep hitting,
     follow-ups a PR surfaced)? Proposals arrive already in build-order form and are NEVER
     promoted by the bot — only a maintainer applies bot:build. Set `proposals: off` to
     disable; note that on a public repo, bot-filed issues are visible to everyone. -->

## Local gates

The command chain that must be green before any PR flips ready:

```
pnpm install --frozen-lockfile
pnpm typecheck && pnpm lint && pnpm test --run && pnpm build && pnpm check:exports
```

Notes on the test suite:

- MySQL integration tests (`data/mysql-core/*`) self-skip when `STUDIO_MYSQL_TEST_URL`
  is unset — no database services are needed for the gate chain.
- A couple of heavyweight suites are excluded from the default aggregate; run them only
  when a change touches them directly (`STUDIO_INCLUDE_HEAVY_LOCAL_TESTS=1`).
- `pnpm check:exports` must run after `pnpm build` — it validates the built export map.
- **Your run is one-shot: the job ends the moment you end your turn.** There is no
  watcher, notification, or later wake-up inside a run — never end a turn waiting on a
  background process. Run gates and long test suites synchronously and wait for them to
  finish. Commit and push BEFORE kicking off a long suite, so a timeout or crash loses
  nothing — unpushed work dies with the job.

## Project pointers

Read this repo's own docs and match its conventions — the factory brings process, not
style:

- `AGENTS.md` — the authoritative agent-facing conventions for this repo (test-first
  bugfixes, ShadCN-only UI, architecture discipline, changesets). Follow it.
- `Architecture/` — architecture docs; read the relevant ones before implementing, and
  update them in the same change if the implementation deviates.
- `FEATURES.md` — long-lived feature documentation; new/changed functionality must be
  documented there in the same PR.
- `RELEASE.md` — release process; normal changes ship with a changeset
  (`pnpm changeset`) in the PR.
- Tests are colocated with the code they cover (vitest projects: checkpoint, data, demo,
  release, ui, e2e) — match the existing layout.

One environment caveat: AGENTS.md describes an interactive dev loop (`pnpm demo:ppg` +
Playwright against `localhost:4310`). The factory's run container has no browser, so
that loop does not apply here — validate behavior through the vitest suites and the
local gates instead, and say so in the PR tour when UI behavior could only be verified
by tests.

## Hazardous operations

The bot has no production access and applies nothing anywhere — see policy § Hazardous
operations. Anything of migration shape gets authored, classified, and documented in the
PR body; applying is the merging human's job.
