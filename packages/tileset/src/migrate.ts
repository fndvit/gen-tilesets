/**
 * Migration — `06-config-schema.md` §4.3, §4.5.
 *
 * §4.3 fixes when `schemaVersion` moves and, in the same breath, what a bump
 * costs:
 *
 * > Most bumps will carry a no-op migration, which is the correct cost: the
 * > migration table gains a row saying *nothing to do*, and the loader gains the
 * > ability to say *this file is newer than this build* instead of *I do not
 * > recognize the key `curve`*.
 *
 * This is that table, and the walk over it. It discharges `06` §12's
 * `[EXTENSION POINT]` — *"`schemaVersion: 2` and a migration path"* — which was
 * open only because there was nothing yet to migrate from.
 *
 * ## Why this is not inside `validate()`
 *
 * `06` §9.2: **validation never coerces.** "No clamping, no rounding, no
 * truncation, no substituting a default for a value that is present but wrong."
 * Rewriting a file's `schemaVersion` is precisely a coercion, and putting it
 * inside the one function whose defining rule forbids coercion would make that
 * rule a thing with an exception rather than a rule.
 *
 * So migration runs **first** and produces a new value; `validate()` then sees a
 * file claiming the one version it knows, and is unchanged by any of this.
 *
 * ## It does not validate, either
 *
 * A migrated file is *shaped for* this build's schema, not proven legal by it.
 * `06` **C5** keeps the two apart, and a migration that also validated would make
 * `validate()` reachable by two paths with two answers — the second source of
 * truth **C8** rejects one level down.
 */

import { SCHEMA_VERSION } from "./validate.js";

/**
 * One step between adjacent schema versions.
 *
 * **A no-op row is still a row.** §4.3 argues the point directly: "A version
 * number that moves only when someone judges the change important is a version
 * number that does not move." The row records that the answer to *what has to
 * change* is *nothing*, which is a fact worth carrying rather than an absence
 * worth omitting.
 */
export interface Migration {
  from: number;
  to: number;
  /** What this step does, surfaced to the author. "nothing to do" is a legal answer. */
  note: string;
  /** Whole-value. Never mutates its input — the caller may still be holding it. */
  upgrade(file: Record<string, unknown>): Record<string, unknown>;
}

/**
 * What `migrate` found. Four cases, kept distinct because they take four
 * different actions and conflating two of them is what produced the defect this
 * module exists to fix.
 *
 * - `current` — nothing to do; the file already declares this build's version.
 * - `migrated` — upgraded, with the steps taken, for the advisory.
 * - `newer` — `09` §12.4's case, and **the only one** where *update the editor,
 *   not the file* is the right advice.
 * - `unrecognized` — absent, not an integer, or a past version with no path.
 *   Left to `validate()`, which reports `SCHEMA_VERSION_MISSING` or
 *   `SCHEMA_VERSION_UNKNOWN` at `/schemaVersion` like any other error.
 */
export type MigrationOutcome =
  | { kind: "current" }
  | { kind: "migrated"; file: unknown; steps: Migration[] }
  | { kind: "newer"; declared: number }
  | { kind: "unrecognized"; declared: unknown };

/**
 * The migration table — `06` §4.5.
 *
 * Ordered, adjacent, and terminating at {@link SCHEMA_VERSION}. A future
 * `2 → 3` row appends here and composes with this one; nothing existing changes.
 */
export const MIGRATIONS: readonly Migration[] = [
  {
    from: 1,
    to: 2,
    // ADR-005 added the `scale` attribute. Its only reach into the *file* is
    // that `Operation.target`'s admissible set gained `"scale"` (`06` §7) --
    // a pure widening, so every legal v1 file is already a structurally legal
    // v2 file. `TileState` gained a field too, but `TileState` is `generate()`'s
    // output and is not in a `TilesetFile` at all; `06` §4.2 puts it outside
    // `schemaVersion`'s remit entirely.
    //
    // The note names no document: the editor shows it in a notice after an
    // import, to someone who cannot open ADR-005.
    note: "nothing to do — `scale` became a value an Operation can target, and no key changed",
    upgrade: (file) => ({ ...file, schemaVersion: 2 }),
  },
  {
    from: 2,
    to: 3,
    // 0.7.0 added the optional top-level `responsive` array. A v2 file has none,
    // and none is what "one shape at every width" was, so every legal v2 file is
    // a legal v3 file. The bump exists so that an older engine meeting a file
    // *with* rules refuses it by version (C2) instead of by an unknown key.
    note: "nothing to do — 0.7.0 added the optional `responsive` rules and changed no key",
    upgrade: (file) => ({ ...file, schemaVersion: 3 }),
  },
  {
    from: 3,
    to: 4,
    // 0.8.0 added the `translateX`/`translateY` attributes. As with `scale` in
    // 1 -> 2, their only reach into the file is that `Operation.target` gained two
    // admissible values -- a pure widening. The bump exists so an older engine
    // meeting a file that *uses* them refuses it by version (C2) rather than with
    // an OUT_OF_RANGE target.
    note: "nothing to do — 0.8.0 widened Operation.target with translateX/translateY and changed no key",
    upgrade: (file) => ({ ...file, schemaVersion: 4 }),
  },
  {
    from: 4,
    to: 5,
    // **The first row that rewrites content, not only the version.** B-009 gave
    // the name `everyNth` to a new row-major count and renamed the old column/row
    // rule `rowColumn`, params and impl unchanged. Renaming the type in every
    // Operation is what makes a v4 file draw exactly as it did.
    //
    // It runs before `validate()`, so it assumes nothing about the shape: a
    // `config` or `operations` that is not what it should be is left for
    // `validate()` to report, and only a well-formed `everyNth` selection moves.
    // Responsive rules hold no Operations (`ResponsiveRule` is shape only), so
    // `config.operations` is the only place to walk.
    note: "renamed the everyNth Selection to rowColumn — everyNth now counts cells row after row",
    upgrade: (file) => {
      const config = file.config;
      if (!isObject(config) || !Array.isArray(config.operations)) return { ...file, schemaVersion: 5 };
      const operations = config.operations.map((op: unknown) =>
        isObject(op) && isObject(op.selection) && op.selection.type === "everyNth"
          ? { ...op, selection: { ...op.selection, type: "rowColumn" } }
          : op,
      );
      return { ...file, schemaVersion: 5, config: { ...config, operations } };
    },
  },
  {
    from: 5,
    to: 6,
    // B-033 made `Operation.selection` a list of layers, always -- even of one
    // (Pol). Wrapping each older selection in a one-item list is the whole
    // rewrite, and it draws byte-identically: layer 0 hashes on the Operation's
    // own `opId:selection` channel, exactly as the lone Selection did.
    //
    // 4 -> 5's discipline: it runs before `validate()`, so it assumes nothing.
    // A `config` or `operations` that is not what it should be is left for
    // `validate()`, and only a selection that is an object (not already an
    // array) is wrapped.
    note: "wrapped every Operation's selection in a list — a selection is made of layers now",
    upgrade: (file) => {
      const config = file.config;
      if (!isObject(config) || !Array.isArray(config.operations)) return { ...file, schemaVersion: 6 };
      const operations = config.operations.map((op: unknown) =>
        isObject(op) && isObject(op.selection) ? { ...op, selection: [op.selection] } : op,
      );
      return { ...file, schemaVersion: 6, config: { ...config, operations } };
    },
  },
  {
    from: 6,
    to: 7,
    // B-041/B-042 added the optional top-level `decoration` block of defaults. A
    // v6 file has none, and none means the built-in defaults, so every legal v6
    // file is a legal v7 file -- 2 -> 3's case. The bump exists so that an older
    // engine meeting a file *with* the block refuses it by version (C2) instead
    // of by an unknown key.
    note: "nothing to do — added the optional `decoration` defaults and changed no key",
    upgrade: (file) => ({ ...file, schemaVersion: 7 }),
  },
];

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Bring a parsed file up to {@link SCHEMA_VERSION}, or say why it cannot be.
 *
 * Takes a parsed value rather than text, for `06` §10's reason: JSON syntax
 * errors belong to whoever called `JSON.parse`.
 *
 * **The declared version is read strictly.** `"1"` is not `1`: §5.2 makes an
 * integer "a JSON number with no fractional part", and accepting the string here
 * would be the coercion this module is careful to keep out of `validate()`,
 * relocated rather than removed.
 */
export function migrate(file: unknown): MigrationOutcome {
  if (!isObject(file)) return { kind: "unrecognized", declared: undefined };

  const declared = file.schemaVersion;
  if (!Number.isSafeInteger(declared)) return { kind: "unrecognized", declared };

  const version = declared as number;
  if (version === SCHEMA_VERSION) return { kind: "current" };
  if (version > SCHEMA_VERSION) return { kind: "newer", declared: version };

  const steps: Migration[] = [];
  let at = version;
  let current: Record<string, unknown> = file;

  // Walked rather than indexed, so a gap in the table is a refusal rather than a
  // silent skip to the next row that happens to fit.
  for (;;) {
    if (at === SCHEMA_VERSION) return { kind: "migrated", file: current, steps };
    const step = MIGRATIONS.find((m) => m.from === at);
    if (step === undefined) return { kind: "unrecognized", declared: version };
    current = step.upgrade(current);
    steps.push(step);
    at = step.to;
  }
}
