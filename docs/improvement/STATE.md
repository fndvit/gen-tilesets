# Improvement plan: state

Updated 2026-12-31 by the session that implemented Phase 0, block 2, and recorded Pol's approval of it.

Read this first. The plan is `IMPROVEMENT_PLAN.md`; how sessions hand over is its section
"Working across sessions". Start a session with `/improve`.

## Now

Phase 0 "Tell the truth" · branch `improve-phase-0` (from `origin/dev`), pushed · pull request
not opened

**Next step: block 2, review**, in a fresh session, against `phase-0/brief.md` "Block 2" and the
log's "block 2 · implement" entry. Then block 3, implement (after export).

Block 1 is implemented, reviewed and approved by Pol. Block 2 is implemented (cb5e2c2) and
approved by Pol (the log's "block 2 · approved" entry), and not yet reviewed by a second session.

Blocks 1 and 2 are on a public preview:
`https://gen-tilesets-editor-git-improve-phase-0-fndvit.vercel.app`, with the docs under
`/docs/`. The backlog item for the phase is **B-047**; every Phase 0 change entry cites it, and
block 2's also cite B-045.

**The docs are part of the editor's site now.** `pnpm build:site` builds both; the docs live
under `/docs`, and the editor links to them with site-relative addresses (`links.ts`). To see
the site as it deploys on this machine: `pnpm build:site`, then
`pnpm --filter @vit-foundation/tileset-editor preview`. Three checks came with block 2: the docs
build's link check, `scripts/docs.test.mjs`, and
`pnpm --filter @vit-foundation/tileset-demo no-build` (block 3 reuses it).

All nine decisions are answered and the brief is frozen. D-01 to D-06 are A. D-07 to D-09 became
one decision, the plan's decision 11: **nothing goes public until the end of the plan** (no npm
publish, no domain, no repository rename). Read the log's "answers recorded" entry for what that
changes in blocks 2, 3 and 5.

**How the work is seen and shipped** (Pol, 2026-12-31; the plan's decision 12): Vercel's
production branch is `main`, and every pushed branch gets a preview deployment. The work is
confirmed on previews, and `main` is merged once everything is confirmed done. So a check that
says "on a preview deployment" needs the branch pushed first.

## Waiting on Pol

- Nothing blocks blocks 3 to 5.
- Nothing waits on block 2: Pol approved the docs' front page, the Internals page and the
  "No build step" section on 2026-12-31. Its review by a second session is still to come.
- Nothing waits on block 1: Pol approved its wording, its two interim pictures and the preview
  bar's earlier wrap on 2026-12-31.
- Only if Pol wants part of the work on `main` before the end: say so first. Blocks 1 to 4 can go
  live alone. The rename, and everything from Phase 1 on, cannot go live before the npm publish
  (the log's "Vercel and shipping answers" entry says why).
- Nothing is registered: the domain and the unscoped npm name were free on 2026-12-31 and stay
  unreserved until the end, by decision 11.
- Optional: allow `git push` for `improve-*` branches in `.claude/settings.json`, as `batch-*` is.
  The first push, on 2026-12-31, was made with your yes in that session.

## Phases

| Phase | Status | Branch | Pull request |
| --- | --- | --- | --- |
| 0 Tell the truth | block 1 of 5 reviewed; block 2 implemented and approved by Pol, not reviewed | `improve-phase-0` | none yet |
| 1 One paste | not started | | |
| 2 The front door | not started; begins with Pol's visual direction | | |
| 3 The page is the editor | not started | | |
| 4 Looks, controls and colour | not started | | |
| 5 A library people can depend on | not started | | |

## Blocks of this phase

| Block | Analysed | Confirmed | Implemented | Reviewed | Tested |
| --- | --- | --- | --- | --- | --- |
| 0 Setup and kickoff | yes | yes (plan approved) | the commit that adds this file | no | step counts run; test, typecheck green |
| 1 Identity | yes | yes (D-01, D-02, D-03: A) | b88d70b, 1f71be3 | yes, f681d81 (tab title, one slip); approved by Pol | test, typecheck, both builds, CI green; browser probe at 1440 and 375 px, on the dev server and on the preview; step counts unchanged |
| 2 Docs, true and deployed | yes | yes (D-01, D-04, D-05: A; plus Pol's two answers of 2026-12-31 in the log) | cb5e2c2; approved by Pol | | test, typecheck, changelog check, both builds and the new link check green; the site built and probed on `vite preview` (17 checks); the no-build pages drawn beside a real export; step counts unchanged; Vercel's build and CI green on cb5e2c2, and the same probe passes on the preview |
| 3 After export | yes | yes (D-01: A) | | | |
| 4 Editor defaults | yes | yes (D-01, D-06: A) | | | |
| 5 Rename to Tilefall | outline only; its own analysis comes first | decisions answered (decision 11); the analysis is still Pol's to confirm | | | |

## Measurements

Run with `pnpm --filter @vit-foundation/tileset-demo newcomer [address] --list`
(`apps/demo/scripts/newcomer/count-steps.mjs`). The baseline was counted against the published
editor, which exports engine version 0.13.0. "Latest" was counted after block 1, on the dev
server, on 2026-12-31, at its review, and again after block 2: unchanged, as neither block
shortens anything.

| Measure | 0.13.0 | Latest | Target | Phase that moves it |
| --- | --- | --- | --- | --- |
| Tour, steps to its end | 14 | 14 | 3, each one performed | 3 |
| Actions to a first picture from Empty | 19 | 19 | 5 | 4 |
| Actions in the editor to a decoration's code | 5 | 5 | 3 | 1, then 3 |
| That code can be pasted as it is | no | no | yes | 1 |
| Steps to a decoration on a page, in all | 13 | 13 | 5 | 1 |

The last row is the editor's 5 actions, plus Export, plus seven steps outside the editor that no
script can count: unzip, install the package, place `tiles/` and `tileset.json`, write the loading
code, write a provider, mount the component, give its container a size. The plan says "at least
12" for the same path; it did not count "Skip tour".
