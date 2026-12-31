# Phase 0: log

One entry per session, appended, never rewritten. The newest is last.

## 2026-12-31 · Phase 0 · block 0 · setup and kickoff

Did:
- Created `improve-phase-0` from `origin/dev` (41544d2). The worktree was on `big-refactor`, which
  sits on `main`'s release commit: same files as `origin/dev`, different history.
- Saved the approved plan as `IMPROVEMENT_PLAN.md`. Two edits against the approved text: the note
  at the top (it described plan mode) now says where the state lives, and one over-long line in
  the Phase 0 rename bullet was re-wrapped.
- Added `docs/improvement/` (this log, `STATE.md`, `phase-0/brief.md`), the `/improve` skill
  (`.claude/skills/improve/SKILL.md`), and the pointer lines in `CLAUDE.md`.
- Wrote `apps/demo/scripts/newcomer/count-steps.mjs` and its `newcomer` package script, from the
  throwaway scripts the audit used.

Checked:
- Ran the step counts against the published editor: tour 14, first picture from Empty 19,
  decoration code 5, and that code is not paste-ready. These match the audit's hand counts.
- `pnpm test`, `pnpm typecheck` and `pnpm changelog check` from the root: all three green
  (32 change entries well-formed). No product code changed, so this proves only that the new
  files broke nothing.

Found:
- Every change entry needs a `Backlog: B-nnn` line or `pnpm changelog check` fails, and the plan's
  blocks have no backlog items. This is D-01. Block 0 has no change entry for that reason, and
  because it changes neither the editor nor the package.
- The sidebar's section order was Pol's decision in batch 01 (D-01 A). The plan reverses it; the
  brief says so where block 4 changes it.
- The package name reaches 165 files, and three stored keys carry it. The keys must not be
  renamed (the brief says why).
- B-045 (docs gaps from first use) covers the same files as block 2, so the brief folds it in.
- Not diagnosed: in the audit, `avoid: { targets: "h1" }` on a plain page cleared nothing when the
  heading sat in a sibling of the renderer's host. Block 2 reproduces it before documenting the
  no-build path.

Not done:
- No review of block 0 by a second session.
- Nothing pushed. The branch is local.

Next session starts with: read Pol's answers in `phase-0/brief.md`. If D-01, D-02 and D-03 are
answered, implement block 1. If the answers changed a block's scope, say so before starting.

## 2026-12-31 · Phase 0 · block 0 · answers recorded

Did:
- Wrote Pol's answers into the nine `Answer:` lines of `brief.md`. Pol gave them in the session,
  not in the file. D-01 to D-06: A. D-07 to D-09: not as offered, see Found. The brief is now
  frozen.
- Added decision 11 to the Decisions table of `IMPROVEMENT_PLAN.md`.
- Updated `STATE.md`.

Checked:
- The branch was `improve-phase-0`, clean, at 74fb9cc, as the last entry left it.
- `packages/tileset/package.json` is `@vit-foundation/gen-tilesets` at 0.13.0, the version that
  is on npm.
- Only Markdown changed, so `pnpm test` and `pnpm typecheck` were not run again.

Found:
- Pol's words for D-07 to D-09: no new domain "until the end", "we won't publish anything until
  the end", and the repository rename waits "for the same reason". No option said that. I read
  "the end" as the end of the plan, not of Phase 0, because Pol set aside D-09's option A, which
  is the end of Phase 0. That reading is mine.
- What it changes, for the blocks that meet it:
  - Blocks 2 and 3 are unaffected. Their no-build page loads `@vit-foundation/gen-tilesets@0.13.0`
    from `esm.sh`, and that version is published, so their checks run as the brief says.
  - Block 5 renames the package in the repository to a name that is not on npm until the end.
    From then on, a check that loads the package from a CDN cannot pass against the real CDN.
    Block 5's analysis must say what stands in for it (a packed tarball served locally is the
    obvious candidate) and must keep the snippets' address correct for the day of publishing.
  - Block 5 runs no outward step and prepares none for now: the npm publish, the deprecation, the
    repository rename, the domain and the Vercel address all move to the end of the plan.
  - Phase 1's "Done when" (a decoration on a blank page in 3 steps, no terminal) needs the web
    component from a CDN. Until the end it can only be shown with the same stand-in. Phase 1's
    kickoff must write its checks with that in mind.
- Not settled, and asked of Pol: whether the live editor is updated before the end. If Phase 0
  reaches the live editor after block 5, its export window gives code for a package that does
  not exist yet. It does not touch blocks 1 to 4.
- The plan's "Still open" item 2 calls registering the name "worth doing before the name appears
  anywhere". Decision 11 accepts that risk: block 1 shows "Tilefall" in the editor while the
  domain and the unscoped npm name are unreserved.

Not done:
- Vercel's production branch and preview deployments are still unknown. Block 2 needs them.
- Nothing pushed. The branch is local.

Next session starts with: block 1, implement. Its first commit adds the Phase 0 backlog item to
`BACKLOG.md` (D-01 A). Before block 2, ask Pol the Vercel question if `STATE.md` still lists it.

## 2026-12-31 · Phase 0 · block 0 · Vercel and shipping answers

Same session as the entry above; Pol answered its two open questions.

Did:
- Recorded the answers in `STATE.md` and as decision 12 in `IMPROVEMENT_PLAN.md`.

Found:
- Pol's words: the editor "can change" before the end; "The production branch is main. But all
  branches get a preview deployment. The idea would be to implement, and then merge into main
  once we confirm everything is done."
- My reading: the editor changes freely on the branches and is looked at on previews; the live
  editor changes when `main` is merged, which is once, after everything is confirmed. With that,
  the question the entry above left open goes away: block 5 stays where it is, because nothing
  that names the unpublished package reaches the live editor before the publish.
- If `main` is ever merged earlier, this is the line: blocks 1 to 4 are coherent with what is on
  npm (0.13.0, old name, no package source change). The rename is not, and neither is anything
  from Phase 1 on, since the editor would hand out code for a package or an entry that npm does
  not have.
- For block 2: the guides' production address does not exist until `main` is merged. The
  editor's link to the guides should be relative to its own site (`/docs/…`) so it works on a
  preview and on production alike; an absolute address is only for the READMEs and
  `package.json`'s `homepage`. Block 2's "on a preview deployment" check needs the branch pushed.

Not done: nothing pushed.

Next session starts with: block 1, implement, as the entry above says.
