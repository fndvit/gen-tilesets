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
