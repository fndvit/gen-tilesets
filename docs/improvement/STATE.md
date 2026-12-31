# Improvement plan: state

Updated 2026-12-31 by the setup and Phase 0 kickoff session.

Read this first. The plan is `IMPROVEMENT_PLAN.md`; how sessions hand over is its section
"Working across sessions". Start a session with `/improve`.

## Now

Phase 0 "Tell the truth" · branch `improve-phase-0` (from `origin/dev`) · pull request not opened

**Next step: none until Pol answers.** `phase-0/brief.md` has nine decisions with empty `Answer:`
lines. D-01 to D-06 unlock blocks 1 to 4. D-07 to D-09 are for block 5 and can wait.

Once D-01 and a block's own decisions are answered, the next session implements that block,
starting with block 1.

## Waiting on Pol

- `phase-0/brief.md`: D-01 (all blocks), D-02 and D-03 (block 1), D-04 and D-05 (block 2),
  D-06 (block 4), D-07 to D-09 (block 5).
- Which branch Vercel publishes to production, and whether pull requests get preview deployments.
- Registering a Tilefall domain and the unscoped npm name. Free on 2026-12-31, not reserved.
- Optional: allow `git push` for `improve-*` branches in `.claude/settings.json`, as `batch-*` is.

## Phases

| Phase | Status | Branch | Pull request |
| --- | --- | --- | --- |
| 0 Tell the truth | block 0 done; blocks 1 to 5 wait for answers | `improve-phase-0` | none yet |
| 1 One paste | not started | | |
| 2 The front door | not started; begins with Pol's visual direction | | |
| 3 The page is the editor | not started | | |
| 4 Looks, controls and colour | not started | | |
| 5 A library people can depend on | not started | | |

## Blocks of this phase

| Block | Analysed | Confirmed | Implemented | Reviewed | Tested |
| --- | --- | --- | --- | --- | --- |
| 0 Setup and kickoff | yes | yes (plan approved) | the commit that adds this file | no | step counts run; test, typecheck green |
| 1 Identity | yes | waits on D-01, D-02, D-03 | | | |
| 2 Docs, true and deployed | yes | waits on D-01, D-04, D-05 | | | |
| 3 After export | yes | waits on D-01 | | | |
| 4 Editor defaults | yes | waits on D-01, D-06 | | | |
| 5 Rename to Tilefall | outline only; its own analysis comes first | waits on D-07, D-08, D-09 | | | |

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
