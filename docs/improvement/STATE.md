# Improvement plan: state

Updated 2026-12-31 by the session that recorded Pol's answers to the Phase 0 brief.

Read this first. The plan is `IMPROVEMENT_PLAN.md`; how sessions hand over is its section
"Working across sessions". Start a session with `/improve`.

## Now

Phase 0 "Tell the truth" · branch `improve-phase-0` (from `origin/dev`) · pull request not opened

**Next step: block 1, implement (identity).** Brief: `phase-0/brief.md`, "Block 1". Its decisions
are answered: D-01 A, D-02 A, D-03 A. Its first commit adds the Phase 0 item to `BACKLOG.md`, as
D-01 says.

All nine decisions are answered and the brief is frozen. D-01 to D-06 are A. D-07 to D-09 became
one decision, the plan's decision 11: **nothing goes public until the end of the plan** (no npm
publish, no domain, no repository rename). Read the log's "answers recorded" entry for what that
changes in blocks 2, 3 and 5.

**How the work is seen and shipped** (Pol, 2026-12-31; the plan's decision 12): Vercel's
production branch is `main`, and every pushed branch gets a preview deployment. The work is
confirmed on previews, and `main` is merged once everything is confirmed done. So a check that
says "on a preview deployment" needs the branch pushed first.

## Waiting on Pol

- Nothing blocks blocks 1 to 5.
- Only if Pol wants part of the work on `main` before the end: say so first. Blocks 1 to 4 can go
  live alone. The rename, and everything from Phase 1 on, cannot go live before the npm publish
  (the log's "Vercel and shipping answers" entry says why).
- Nothing is registered: the domain and the unscoped npm name were free on 2026-12-31 and stay
  unreserved until the end, by decision 11.
- Optional: allow `git push` for `improve-*` branches in `.claude/settings.json`, as `batch-*` is.

## Phases

| Phase | Status | Branch | Pull request |
| --- | --- | --- | --- |
| 0 Tell the truth | block 0 done; decisions answered; block 1 is next | `improve-phase-0` | none yet |
| 1 One paste | not started | | |
| 2 The front door | not started; begins with Pol's visual direction | | |
| 3 The page is the editor | not started | | |
| 4 Looks, controls and colour | not started | | |
| 5 A library people can depend on | not started | | |

## Blocks of this phase

| Block | Analysed | Confirmed | Implemented | Reviewed | Tested |
| --- | --- | --- | --- | --- | --- |
| 0 Setup and kickoff | yes | yes (plan approved) | the commit that adds this file | no | step counts run; test, typecheck green |
| 1 Identity | yes | yes (D-01, D-02, D-03: A) | | | |
| 2 Docs, true and deployed | yes | yes (D-01, D-04, D-05: A) | | | |
| 3 After export | yes | yes (D-01: A) | | | |
| 4 Editor defaults | yes | yes (D-01, D-06: A) | | | |
| 5 Rename to Tilefall | outline only; its own analysis comes first | decisions answered (decision 11); the analysis is still Pol's to confirm | | | |

## Measurements

Run with `pnpm --filter @vit-foundation/tileset-demo newcomer [address] --list`
(`apps/demo/scripts/newcomer/count-steps.mjs`). The baseline was counted against the published
editor, which exports engine version 0.13.0.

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
