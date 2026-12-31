---
name: improve
description: Continue the improvement plan (IMPROVEMENT_PLAN.md) from where the last session left it. Use when asked to continue, resume or work on the improvement plan, a phase or a block of it, or the Tilefall work.
argument-hint: "[kickoff | block <n> | review <n> | close]"
---

# Continue the improvement plan

The plan runs over many sessions, and you know nothing of the last one. The repository carries the
context. Do these five steps in order. `IMPROVEMENT_PLAN.md`, "Working across sessions", is the
full description; this file is the routine.

If an argument was given (`$ARGUMENTS`), it names the kind of session Pol wants. If none was
given, `STATE.md` says what the next step is.

## 1. Read

In this order:

1. `CLAUDE.md` and `ARCHITECTURE.md`.
2. `docs/improvement/STATE.md`.
3. In `IMPROVEMENT_PLAN.md`: Goal, Decisions, and the current phase's section.
4. The current phase's `docs/improvement/phase-N/brief.md`.
5. The last two entries of `docs/improvement/phase-N/log.md`.

For a block that touches the editor's look, also `apps/editor/DESIGN_SYSTEM.md`. For any rule
about entries, gates or hotspots, `docs/Batch-workflow.md`.

## 2. Check the state against the repository

`STATE.md` was written by another session and may be stale. Before trusting it:

- the branch is the one it names (`git status -sb`);
- the working tree is clean;
- the last commit matches the last log entry (`git log --oneline -5`);
- the pull request, if it names one, is in the state it says (`gh pr view`).

If any of these disagree, stop and tell Pol what you found. Do not repair it by guessing.

## 3. Say back what you will do

In a few lines: the phase, the block, the one step this session does, and what it leaves alone.
Then do it. Do not wait for a reply unless something is unclear.

## 4. Do only that step

One kind of session, then stop:

| Kind | What it does |
| --- | --- |
| Kickoff | Analysis only, no code. Writes the phase's `brief.md`: blocks and decisions for Pol. |
| Block | Implements one confirmed block, tests it, writes its change entry, commits. |
| Review | Checks a block against the brief. Never the session that wrote it. Fixes mechanical slips, reports the rest. After the last block, opens the pull request to `dev`. |
| Close | After Pol merges: re-runs the step counts, records them, lists backlog items to move. |

Rules:

- A decision with an empty `Answer:` means the block is not ready. Stop and list what waits.
- If the brief turns out wrong or impossible, do not improvise. Write `BLOCKED:` in the log with
  what you found and the options you see, and stop.
- Never edit `IMPROVEMENT_PLAN.md` or a frozen `brief.md`. A changed decision is Pol's, and goes
  in the plan's Decisions table with its date.
- One phase is one branch from `origin/dev` and one pull request to `dev`, opened after the last
  block. Never merge, and never push to `dev` or `main`.
- The existing gates hold: a change entry per block (`docs/changes/improvement-phase-N/`), a docs
  page for every new source file, and no edits to `CHANGELOG.md`, the package version or
  `BACKLOG.md` unless the brief's decisions say otherwise.
- Logic goes in a `.ts` file a test can import, never only in a `.svelte` file.
- If the block changed what a visitor has to do, update the walk in
  `apps/demo/scripts/newcomer/count-steps.mjs` and run it.

## 5. Hand over before ending

A session that skips this has not finished its block.

1. `pnpm test` and `pnpm typecheck` green from the root. `pnpm changelog check` if an entry was
   added. The package and docs builds if `docs/Batch-workflow.md` says the change needs them.
2. Commit.
3. Append an entry to the phase's `log.md`:

   ```markdown
   ## <date> · Phase N · block n · <kickoff | implement | review | close>
   Did: what changed, with commit ids.
   Checked: what was run and what was seen. Not "should work".
   Found: what the brief did not foresee.
   Not done: what is left of this step, or "nothing".
   Next session starts with: the exact next step, and any open decision.
   ```

4. Update `STATE.md`: the "Now" section, "Waiting on Pol", the two tables, and the measurements if
   they were re-run.
5. Commit the log and the state.
6. Tell Pol what comes next and what waits on them.
