# Improvement plan: state

Updated 2027-01-02 by the session that reviewed Phase 0, block 4.

Read this first. The plan is `IMPROVEMENT_PLAN.md`; how sessions hand over is its section
"Working across sessions". Start a session with `/improve`.

## Now

Phase 0 "Tell the truth" · branch `improve-phase-0` (from `origin/dev`), pushed · pull request
not opened

**Next step: block 5's own analysis** (the rename to Tilefall), in a fresh session, from
`phase-0/brief.md` "Block 5" and the plan's decision 11. Analysis for Pol to confirm; no edit.

**Block 4 is implemented (1c9db1e) and reviewed (88f60a7); Pol has not looked at it yet.** The
grid overlay is off by default; the sidebar is Tiles, Operations, Grid & size (closed),
Breakpoints; on a phone the picture is pinned at the top and the controls scroll beneath it;
the tour follows the new order. The review fixed four stale texts and no code, and checked the
block in Chrome, WebKit and Firefox. What it found and did not fix is in the log's "block 4 ·
review" entry.

**The one finding that is Pol's to decide: the height that decides pinning (choice 3 below).**
The picture is pinned only from 640 px of window height. With the browser's bars showing, an
iPhone 12 Mini or 13 Mini (629 px) and an iPhone 11 Pro (635) are under it, and an iPhone 15
(659) clears it by 19 px. On an unpinned phone a first visit ends with the page scrolled to the
sidebar and 70 px of the picture showing, and three tour steps (6 to 8) ring a strip at the
window's top in place of the picture. The second was so before block 4 at that height; it is
not a regression. Options are in the log. It does not block block 5.

**Five choices were made for Pol, in the plan Pol approved at the start of the implementing
session:**
1. Keyboard order equals reading order because the two regions change places in the document at
   40rem (`shell.ts`), not by CSS. The change waits while a modal dialog is open in either
   region.
2. On a phone the Randomness footer scrolls with the sections, as the last card.
3. A narrow window that is also short (under 40rem high) is not pinned: picture first, and the
   page scrolls.
4. The tour closes Grid & size again when it leaves that step, if the tour opened it.
5. On a phone the tour's build steps always cut out the picture alone.

**Block 3 is implemented (ac6024e, c5be34c), reviewed (a5a54a2) and approved by Pol
(2027-01-02).** The review fixed three
stale texts and no code. What it found and did not fix is in the log's "block 3 · review" entry;
the one a visitor could meet is that the agents page gives no base path for SvelteKit 2, and
Pol decided on 2027-01-02 to leave that as it is.

**Block 3 departs from the brief in two places, both by Pol's decision on 2027-01-01.**
Decision 14: the window after Export gives a short prompt for a coding
agent, not two tabs of code; the prompt sends the agent to a new docs page, "For coding agents"
(`guides/agents.md`). Decision 13: four messages in `validate.ts` and `migrate.ts` were reworded,
message text only. So the brief's "copies the HTML block, and the pasted page draws tiles" was
not built; the log says what stands in for it (the prompt run for real, twice).

**The agents page says one thing the code does not do yet, by Pol's decision on 2027-01-02
(decision 15, c5be34c).** It says a design with Reseed on load draws a different picture on each
load, and tells the agent to pass no `loadSalt`. The renderer's `loadSalt` still defaults to `0`.
**B-040 in Phase 1 (`loadSalt: "auto"`) is owed for it**, before anything is published. Phase 1's
kickoff must plan it, replace the `it.todo` in `apps/editor/src/agent-guide.test.ts` with a real
test, and bring the getting-started guide and the options table into line.

Blocks 1 and 2 are implemented, reviewed and approved by Pol too. Block 2's review (7eda6c8) fixed
four slips; the one a visitor could meet was the hosting guide's plain-page example, which laid
its text under the tileset. What the review found and did not fix is in the log's "block 2 ·
review" entry. One of those is for block 5: after the rename, the docs' no-build pages must name
a package that is on no CDN until the end of the plan, and the test that holds their version
(`scripts/docs.test.mjs`) is keyed on the package's name.

Blocks 1 to 4 are on a public preview:
`https://gen-tilesets-editor-git-improve-phase-0-fndvit.vercel.app`, with the docs under
`/docs/`. The backlog item for the phase is **B-047**; every Phase 0 change entry cites it, and
block 2's also cite B-045.

**The docs are part of the editor's site now.** `pnpm build:site` builds both; the docs live
under `/docs`, and the editor links to them with site-relative addresses (`links.ts`). To see
the site as it deploys on this machine: `pnpm build:site`, then
`pnpm --filter @vit-foundation/tileset-editor preview`. Four checks came with block 2: the docs
build's link check, `scripts/docs.test.mjs` and `scripts/base-links.test.mjs` (both in
`pnpm test`), and `pnpm --filter @vit-foundation/tileset-demo no-build`. Two came with block 3:
`scripts/plain-messages.test.mjs` (no citation in a string a user reads) and the editor's
`agent-guide.test.ts` (the agents page names only what the package exports).

All nine decisions are answered and the brief is frozen. The plan's Decisions table has two
later rows that change block 3 (13, 14 and 15, above). D-01 to D-06 are A. D-07 to D-09 became
one decision, the plan's decision 11: **nothing goes public until the end of the plan** (no npm
publish, no domain, no repository rename). Read the log's "answers recorded" entry for what that
changes in blocks 2, 3 and 5.

**How the work is seen and shipped** (Pol, 2026-12-31; the plan's decision 12): Vercel's
production branch is `main`, and every pushed branch gets a preview deployment. The work is
confirmed on previews, and `main` is merged once everything is confirmed done. So a check that
says "on a preview deployment" needs the branch pushed first.

## Waiting on Pol

- Nothing blocks block 5's analysis.
- **Block 4, a look when you can, on a real phone if possible:** the preview address above. The
  picture at the top with the controls under it; the tour from start to end; and the five
  choices under "Now". One thing you may not expect: an Empty tileset is now a blank white
  area (the grid used to show where the tileset would be).
- **Block 4, one decision: the pin height** ("Now", and the log's "block 4 · review"). Lower
  it, keep it and fix the unpinned layout's two faults, or accept it. If your phone is an
  iPhone Mini, an 11 Pro or smaller, you will see the unpinned layout.
- **What only a real phone can show,** and no session has checked: the browser's bars hiding as
  the page scrolls, the on-screen keyboard over the pinned layout, and Safari itself. Also one
  thing seen in Playwright's WebKit that is not block 4's: "Changes won't be kept across
  reloads", then a reload with "16 pictures didn't load". Probably a private-session limit;
  worth one look in Safari.
- Nothing waits on block 3: Pol approved the window after Export, the prompt's wording and the
  docs page "For coding agents" on 2027-01-02, after its review. Decided with it: the agents
  page keeps its provider comment as it is, with no clause for SvelteKit 2's `base`. The known
  cost of decision 15 stands until B-040: an agent that checks a design with Reseed on load
  finds one picture and says the page is wrong for 0.13.0.
- Nothing waits on block 2: Pol approved the docs' front page, the Internals page and the
  "No build step" section on 2026-12-31, and it is reviewed. Worth a look, but nothing to
  decide: the hosting guide's "On a plain page" example changed at the review.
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
| 0 Tell the truth | blocks 1, 2 and 3 of 5 implemented, reviewed and approved by Pol; block 4 implemented and reviewed, not yet seen by Pol | `improve-phase-0` | none yet |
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
| 2 Docs, true and deployed | yes | yes (D-01, D-04, D-05: A; plus Pol's two answers of 2026-12-31 in the log) | cb5e2c2; approved by Pol | yes, 7eda6c8 (four slips; the hosting example's text was under the tileset) | test, typecheck, changelog check, both builds and the link check green, before and after the review's fixes; the site built and probed on `vite preview` (17 checks at implement, 13 at review); the no-build pages drawn beside a real export; the hosting example probed in Chrome; step counts unchanged; Vercel's build and CI green on cb5e2c2 and on 7eda6c8, and the probe passes on the preview both times |
| 3 After export | yes | yes (D-01: A; plus the plan's decisions 13 and 14, Pol, 2027-01-01, and 15, 2027-01-02) | ac6024e, c5be34c; approved by Pol | yes, a5a54a2 (three stale texts, no code) | test, typecheck, changelog check, both builds and the link check green, before and after the review's fixes; the window probed on `vite preview` at 1440 and 375 px (30 checks at implement, 44 at review, by a second probe); the prompt run for real by two fresh agents, and both results drew; each reworded message seen where it shows, at implement and again at review; both new tests seen to fail on a planted fault; the agents page fetched from the preview address; `no-build` and the step counts unchanged; Vercel's build and CI green on ac6024e and on a5a54a2, and the probe passes on the preview both times |
| 4 Editor defaults | yes | yes (D-01, D-06: A; plus the five choices in the plan Pol approved, 2027-01-02) | 1c9db1e | yes, 88f60a7 (four stale texts, no code) | test, typecheck, changelog check, both builds and the link check green, before and after the review's fixes; six planted faults seen to fail eleven new tests at implement, five more seen to fail thirteen at review; Playwright probes on the dev server, on `vite preview` and on the preview deployment, same results: first screen at five sizes, both tours at four sizes with Back, Skip operations, Esc and a user-opened Grid & size, crossing 40rem both ways with three dialogs (30 checks), Tab order at three sizes (109 stops each), the grid toggle; the phone walk said no before and yes after; step counts unchanged; at review a second probe, 711 checks a browser in Chrome, WebKit and Firefox, on `vite preview` and on the preview deployment, with seven phone window sizes (every miss accounted for in the log; three are the unpinned tour steps); Vercel's build and CI green on 1c9db1e and on 88f60a7 |
| 5 Rename to Tilefall | outline only; its own analysis comes first | decisions answered (decision 11); the analysis is still Pol's to confirm | | | |

## Measurements

Run with `pnpm --filter @vit-foundation/tileset-demo newcomer [address] --list`
(`apps/demo/scripts/newcomer/count-steps.mjs`). The baseline was counted against the published
editor, which exports engine version 0.13.0. "Latest" was counted after block 1, on the dev
server, on 2026-12-31, at its review, after block 2, at block 2's review on 2027-01-01, after
block 3 and at its review on 2027-01-02, and after block 4 and at its review on 2027-01-02 (on
the preview deployment): unchanged. No block so far shortens a counted walk. Block 4 added the phone row,
which is a yes or no, not a count; its "0.13.0" is the editor before block 4, at 390 × 844.
Block 3 shortens the uncounted part
of the last row for someone with a coding agent (unzip, paste the prompt), which no script counts.

| Measure | 0.13.0 | Latest | Target | Phase that moves it |
| --- | --- | --- | --- | --- |
| Tour, steps to its end | 14 | 14 | 3, each one performed | 3 |
| Actions to a first picture from Empty | 19 | 19 | 5 | 4 |
| Actions in the editor to a decoration's code | 5 | 5 | 3 | 1, then 3 |
| That code can be pasted as it is | no | no | yes | 1 |
| Steps to a decoration on a page, in all | 13 | 13 | 5 | 1 |
| On a phone, the picture is in the first screen | no | yes | yes | 0 (block 4) |

The last row is the editor's 5 actions, plus Export, plus seven steps outside the editor that no
script can count: unzip, install the package, place `tiles/` and `tileset.json`, write the loading
code, write a provider, mount the component, give its container a size. The plan says "at least
12" for the same path; it did not count "Skip tour".
