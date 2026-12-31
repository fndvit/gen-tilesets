# Improvement plan: state

Updated 2026-12-31 by the session that reviewed Phase 0, block 1.

Read this first. The plan is `IMPROVEMENT_PLAN.md`; how sessions hand over is its section
"Working across sessions". Start a session with `/improve`.

## Now

Phase 0 "Tell the truth" · branch `improve-phase-0` (from `origin/dev`), pushed · pull request
not opened

**Next step: block 2, implement** (docs that tell the truth, and deployed). Brief:
`phase-0/brief.md`, "Block 2". Read the log's "Vercel and shipping answers" entry first: the
editor's link to the guides is relative to its own site. Then block 2, review.

Block 1 is implemented and reviewed (the log's "block 1 · review" entry).

Block 1 is on a public preview:
`https://gen-tilesets-editor-git-improve-phase-0-fndvit.vercel.app`. The backlog item for the
phase is **B-047**; every Phase 0 change entry cites it.

All nine decisions are answered and the brief is frozen. D-01 to D-06 are A. D-07 to D-09 became
one decision, the plan's decision 11: **nothing goes public until the end of the plan** (no npm
publish, no domain, no repository rename). Read the log's "answers recorded" entry for what that
changes in blocks 2, 3 and 5.

**How the work is seen and shipped** (Pol, 2026-12-31; the plan's decision 12): Vercel's
production branch is `main`, and every pushed branch gets a preview deployment. The work is
confirmed on previews, and `main` is merged once everything is confirmed done. So a check that
says "on a preview deployment" needs the branch pushed first.

## Waiting on Pol

- Nothing blocks blocks 2 to 5.
- Block 1, to look at on the preview when you can: the description, the npm description,
  "Package version" in the Help menu, and the two interim pictures (tab icon, link picture).
  Say if any wording should change. The tab title is settled: "Tilefall" alone; the link
  preview's title keeps the sentence (Pol, 2026-12-31).
- Block 1, one cost to look at: with the name in it, the preview's top bar is two rows below a
  1218 px window in Page mode (it was one row at 1152 px). Say if that is not acceptable.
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
| 0 Tell the truth | block 1 of 5 implemented and reviewed | `improve-phase-0` | none yet |
| 1 One paste | not started | | |
| 2 The front door | not started; begins with Pol's visual direction | | |
| 3 The page is the editor | not started | | |
| 4 Looks, controls and colour | not started | | |
| 5 A library people can depend on | not started | | |

## Blocks of this phase

| Block | Analysed | Confirmed | Implemented | Reviewed | Tested |
| --- | --- | --- | --- | --- | --- |
| 0 Setup and kickoff | yes | yes (plan approved) | the commit that adds this file | no | step counts run; test, typecheck green |
| 1 Identity | yes | yes (D-01, D-02, D-03: A) | b88d70b, 1f71be3 | yes, f681d81 (tab title, one slip) | test, typecheck, both builds, CI green; browser probe at 1440 and 375 px, on the dev server and on the preview; step counts unchanged |
| 2 Docs, true and deployed | yes | yes (D-01, D-04, D-05: A) | | | |
| 3 After export | yes | yes (D-01: A) | | | |
| 4 Editor defaults | yes | yes (D-01, D-06: A) | | | |
| 5 Rename to Tilefall | outline only; its own analysis comes first | decisions answered (decision 11); the analysis is still Pol's to confirm | | | |

## Measurements

Run with `pnpm --filter @vit-foundation/tileset-demo newcomer [address] --list`
(`apps/demo/scripts/newcomer/count-steps.mjs`). The baseline was counted against the published
editor, which exports engine version 0.13.0. "Latest" was counted after block 1, on the dev
server, on 2026-12-31, and again at its review: unchanged, as that block shortens nothing.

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
